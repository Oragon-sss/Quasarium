import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectCode, compareCode } from './heap-code-owners.mjs';

function fixture({ changed = false, shared = false, weak = false, hidden = false } = {}) {
  const definitions = [
    { id: 1, type: 0, name: '(root)', bytes: 0, links: [] },
    { id: 3, type: 1, name: 'system / SharedFunctionInfo / render', bytes: 16, links: [['script', 4], ['trusted_function_data', 3]] },
    { id: 5, type: 2, name: 'render', bytes: 24, links: [['shared', 1], ['code', 3]] },
    { id: changed ? 17 : 7, type: 1, name: 'system / Code', bytes: changed ? 64 : 48, links: [['instruction_stream', 5]] },
    { id: 9, type: 1, name: 'system / Script / http://localhost/assets/react.js', bytes: 16, links: [] },
    { id: changed ? 19 : 11, type: 1, name: 'system / InstructionStream', bytes: changed ? 256 : 128, links: [] },
  ];
  if (shared) {
    definitions.push({ id: 21, type: 1, name: 'system / SharedFunctionInfo / update', bytes: 16, links: [['script', 4], ['trusted_function_data', 3]] });
    definitions.push({ id: 23, type: 2, name: 'update', bytes: 24, links: [['shared', 6], ['code', 3]] });
  }
  if (hidden) {
    definitions[3].links.push(['deoptimization_data', definitions.length]);
    definitions.push({ id: 25, type: 1, name: 'system / ProtectedFixedArray', bytes: 32,
      links: [['payload', definitions.length + 1, 2]] });
    definitions.push({ id: 27, type: 1, name: 'system / TrustedByteArray', bytes: 64, links: [] });
  }
  const strings = [], nodes = [], edges = [];
  const intern = text => { strings.push(text); return strings.length - 1; };
  for (const definition of definitions) {
    nodes.push(definition.type, intern(definition.name), definition.id, definition.bytes, definition.links.length);
    for (const [key, target, edgeType = 0] of definition.links)
      edges.push(weak && ['code', 'trusted_function_data'].includes(key) ? 1 : edgeType, intern(key), target * 5);
  }
  return { snapshot: { meta: { node_fields: ['type', 'name', 'id', 'self_size', 'edge_count'],
    node_types: [['synthetic', 'code', 'closure']], edge_fields: ['type', 'name_or_index', 'to_node'],
    edge_types: [['internal', 'weak', 'hidden']] } }, nodes, edges, strings };
}

test('attributes replacement code to the same surviving function rather than inventing new functions', () => {
  const value = compareCode(inspectCode(fixture()), inspectCode(fixture({ changed: true })));
  assert.deepEqual(value.functionCounts, { before: 1, after: 1, added: 0, removed: 0 });
  assert.deepEqual(value.totalComponentBytes, { before: 176, after: 320 });
  assert.deepEqual(value.codeBlockSummary, { before: { codeBlocks: 1, maxBlocksPerSharedFunction: 1 }, after: { codeBlocks: 1, maxBlocksPerSharedFunction: 1 } });
  assert.equal(value.bySource.find(s => s.source === '/assets/react.js').afterBytes, 320);
  assert.deepEqual(value.newComponentOwners.map(r => r.existingFunctionIds), [[3], [3]]);
  assert.ok(value.newComponentOwners.every(r => r.newFunctionIds.length === 0));
  assert.deepEqual(value.newComponentSummary, { count: 2, bytes: 320, existingFunctionsOnly: 2, withNewFunctions: 0, unowned: 0 });
});

test('counts code shared by multiple closures once', () => {
  const value = inspectCode(fixture({ shared: true }));
  assert.equal(value.functions.length, 2);
  assert.equal(value.records.reduce((sum, r) => sum + r.bytes, 0), 176);
  assert.ok(value.records.every(r => r.functionIds.length === 2));
});

test('weak links do not establish code ownership and missing owners remain unattributed', () => {
  const value = inspectCode(fixture({ weak: true }));
  assert.ok(value.records.every(r => r.source === '(unattributed)' && r.functionIds.length === 0));
});

test('attributes hidden deoptimization payloads without following maps or unrelated objects', () => {
  const value = inspectCode(fixture({ hidden: true }));
  assert.equal(value.records.reduce((sum, r) => sum + r.bytes, 0), 272);
  assert.ok(value.records.every(r => r.source === '/assets/react.js' && r.functionIds[0] === 3));
});

test('detects newly retained shared functions even when code is shared with an old function', () => {
  const value = compareCode(inspectCode(fixture()), inspectCode(fixture({ shared: true, changed: true })));
  assert.deepEqual(value.functionCounts, { before: 1, after: 2, added: 1, removed: 0 });
  assert.equal(value.newComponentSummary.withNewFunctions, 2);
  assert.ok(value.newComponentOwners.every(r => r.newFunctionIds[0] === 21));
});
