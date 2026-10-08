import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, unlinkSync, rmdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

test('heap diff separates replacement from growth and excludes weak retaining edges', () => {
  const directory = mkdtempSync(join(tmpdir(), 'quasarium-heap-diff-'));
  const paths = ['before.json', 'after.json', 'summary.json'].map(name => join(directory, name));
  const meta = {
    node_fields: ['type', 'name', 'id', 'self_size', 'edge_count'],
    node_types: [['synthetic', 'object', 'code', 'closure']],
    edge_fields: ['type', 'name_or_index', 'to_node'],
    edge_types: [['internal', 'weak']],
  };
  const strings = ['(root)', 'Object', 'jit', 'retainer', 'callback'];
  const before = { snapshot: { meta }, strings,
    nodes: [0, 0, 1, 0, 2, 1, 1, 3, 24, 0, 3, 4, 5, 32, 0],
    edges: [0, 3, 5, 0, 3, 10] };
  const after = { snapshot: { meta }, strings,
    nodes: [0, 0, 1, 0, 3, 1, 1, 7, 24, 0, 2, 2, 9, 48, 0, 1, 1, 11, 24, 0],
    edges: [0, 3, 5, 0, 3, 10, 1, 3, 15] };
  try {
    writeFileSync(paths[0], JSON.stringify(before)); writeFileSync(paths[1], JSON.stringify(after));
    execFileSync(process.execPath, ['scripts/heap-diff.mjs', ...paths]);
    const summary = JSON.parse(readFileSync(paths[2], 'utf8'));
    assert.equal(summary.afterBytes - summary.beforeBytes, 40);
    assert.equal(summary.typeDeltas.reduce((sum, group) => sum + group.bytesDelta, 0), 40);
    assert.equal(summary.netGrowth.find(group => group.type === 'object').countDelta, 1);
    assert.equal(summary.netGrowth.find(group => group.type === 'closure').countDelta, -1);
    assert.deepEqual(summary.diagnosticMarkers, { before: { utilityScriptObjects: 0, inspectorResourceRecords: 0 }, after: { utilityScriptObjects: 0, inspectorResourceRecords: 0 } });
    const objects = summary.growing.find(group => group.type === 'object');
    assert.equal(objects.count, 2); // Two new IDs, but only one net additional object.
    assert.ok(objects.paths[0].some(part => part.includes('internal:retainer')));
    assert.deepEqual(objects.paths[1], ['No strong root found within search cap']);
  } finally {
    for (const path of paths) { if (existsSync(path)) unlinkSync(path); }
    rmdirSync(directory);
  }
});

test('diagnostic markers count actual UtilityScript and native resource nodes, not strings', () => {
  const directory = mkdtempSync(join(tmpdir(), 'quasarium-heap-markers-'));
  const paths = ['before.json', 'after.json', 'summary.json'].map(name => join(directory, name));
  const meta = { node_fields: ['type', 'name', 'id', 'self_size', 'edge_count'],
    node_types: [['synthetic', 'object', 'native', 'string']],
    edge_fields: ['type', 'name_or_index', 'to_node'], edge_types: [['internal']] };
  const strings = ['(root)', 'UtilityScript', 'blink::NetworkResourcesData::ResourceData', 'retainer'];
  const before = { snapshot: { meta }, strings,
    nodes: [0, 0, 1, 0, 1, 1, 1, 3, 24, 0], edges: [0, 3, 5] };
  const after = { snapshot: { meta }, strings,
    nodes: [0, 0, 1, 0, 3, 1, 1, 3, 24, 0, 2, 2, 5, 288, 0, 3, 1, 7, 16, 0],
    edges: [0, 3, 5, 0, 3, 10, 0, 3, 15] };
  try {
    writeFileSync(paths[0], JSON.stringify(before)); writeFileSync(paths[1], JSON.stringify(after));
    execFileSync(process.execPath, ['scripts/heap-diff.mjs', ...paths]);
    const summary = JSON.parse(readFileSync(paths[2], 'utf8'));
    assert.deepEqual(summary.diagnosticMarkers, { before: { utilityScriptObjects: 1, inspectorResourceRecords: 0 }, after: { utilityScriptObjects: 1, inspectorResourceRecords: 1 } });
  } finally {
    for (const path of paths) { if (existsSync(path)) unlinkSync(path); }
    rmdirSync(directory);
  }
});
