// Offline ownership attribution, not a retained-size/dominator estimator.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const follow = new Set(['shared', 'script', 'code', 'trusted_function_data', 'instruction_stream',
  'deoptimization_data', 'relocation_info', 'source_position_table', 'bytecode_offset_table', 'interpreter_data']);
const components = new Set(['system / Code', 'system / InstructionStream', 'system / TrustedByteArray',
  'system / ProtectedFixedArray', 'system / TrustedWeakFixedArray', 'system / BytecodeArray']);

export function inspectCode(heap) {
  const meta = heap.snapshot.meta, nf = meta.node_fields, ef = meta.edge_fields;
  const width = nf.length, ew = ef.length;
  const ni = nf.indexOf('name'), ti = nf.indexOf('type'), id = nf.indexOf('id');
  const size = nf.indexOf('self_size'), count = nf.indexOf('edge_count');
  const et = ef.indexOf('type'), en = ef.indexOf('name_or_index'), to = ef.indexOf('to_node');
  const types = meta.node_types[ti], edgeTypes = meta.edge_types[et], nodes = new Map();
  let cursor = 0;
  for (let offset = 0; offset < heap.nodes.length; offset += width) {
    const node = { id: heap.nodes[offset + id], type: types[heap.nodes[offset + ti]],
      name: heap.strings[heap.nodes[offset + ni]], bytes: heap.nodes[offset + size], links: new Map() };
    for (let i = 0; i < heap.nodes[offset + count]; i++, cursor += ew) {
      const edgeType = edgeTypes[heap.edges[cursor + et]];
      if (edgeType === 'weak') continue;
      const raw = heap.edges[cursor + en], key = heap.strings[raw];
      if (edgeType === 'internal' && follow.has(key)) node.links.set(key, heap.edges[cursor + to]);
      else if (node.type === 'code' && components.has(node.name) && ['hidden', 'element'].includes(edgeType))
        node.links.set(`${edgeType}:${raw}`, heap.edges[cursor + to]);
    }
    nodes.set(offset, node);
  }
  const functions = new Map(), owners = new Map();
  for (const [offset, node] of nodes) {
    if (node.type !== 'code' || !/^system \/ SharedFunctionInfo(?: \/|$)/.test(node.name)) continue;
    const script = nodes.get(node.links.get('script'));
    let source = script?.name.replace(/^system \/ Script(?: \/ )?/, '') || '(anonymous)';
    try { source = new URL(source).pathname; } catch { /* Anonymous/builtin scripts remain explicit. */ }
    functions.set(offset, { id: node.id, name: node.name.replace(/^system \/ SharedFunctionInfo(?: \/ )?/, ''), source });
  }
  function associate(codeOffset, functionOffset) {
    if (codeOffset === undefined || !functions.has(functionOffset)) return;
    const pending = [codeOffset], visited = new Set();
    for (let i = 0; i < pending.length; i++) {
      const offset = pending[i], node = nodes.get(offset);
      if (!node || visited.has(offset) || node.type !== 'code' || !components.has(node.name)) continue;
      visited.add(offset);
      const set = owners.get(offset) ?? new Set(); set.add(functionOffset); owners.set(offset, set);
      for (const [key, target] of node.links)
        if (key !== 'shared' && key !== 'script') pending.push(target);
    }
  }
  for (const [offset] of functions) associate(nodes.get(offset).links.get('trusted_function_data'), offset);
  for (const node of nodes.values()) if (node.type === 'closure') associate(node.links.get('code'), node.links.get('shared'));
  const records = [];
  for (const [offset, node] of nodes) {
    if (node.type !== 'code' || !components.has(node.name)) continue;
    const assigned = [...(owners.get(offset) ?? [])].map(index => functions.get(index));
    const sources = [...new Set(assigned.map(owner => owner.source))].sort();
    records.push({ id: node.id, name: node.name, bytes: node.bytes,
      source: sources.length === 0 ? '(unattributed)' : sources.length === 1 ? sources[0] : '(shared across sources)',
      functionIds: assigned.map(owner => owner.id).sort((a, b) => a - b) });
  }
  return { functions: [...functions.values()], records };
}

export function compareCode(before, after) {
  const previousIds = new Set(before.functions.map(info => info.id));
  const nextIds = new Set(after.functions.map(info => info.id));
  const previousRecords = new Set(before.records.map(record => record.id));
  const sources = [...new Set([...before.functions, ...after.functions].map(info => info.source))].sort();
  const tally = (state, source) => state.records.filter(record => record.source === source).reduce((sum, record) => sum + record.bytes, 0);
  const sourceNames = [...new Set([...sources, ...before.records.map(r => r.source), ...after.records.map(r => r.source)])].sort();
  const newComponents = after.records.filter(r => !previousRecords.has(r.id)).map(record => ({ ...record,
    existingFunctionIds: record.functionIds.filter(id => previousIds.has(id)),
    newFunctionIds: record.functionIds.filter(id => !previousIds.has(id)) }));
  function codeBlockSummary(state) {
    const counts = new Map();
    for (const record of state.records) if (record.name === 'system / Code')
      for (const id of record.functionIds) counts.set(id, (counts.get(id) ?? 0) + 1);
    return { codeBlocks: state.records.filter(r => r.name === 'system / Code').length,
      maxBlocksPerSharedFunction: Math.max(0, ...counts.values()) };
  }
  return { functionCounts: { before: before.functions.length, after: after.functions.length,
    added: after.functions.filter(info => !previousIds.has(info.id)).length,
    removed: before.functions.filter(info => !nextIds.has(info.id)).length },
    totalComponentBytes: { before: before.records.reduce((sum, r) => sum + r.bytes, 0), after: after.records.reduce((sum, r) => sum + r.bytes, 0) },
    codeBlockSummary: { before: codeBlockSummary(before), after: codeBlockSummary(after) },
    bySource: sourceNames.map(source => ({ source, beforeBytes: tally(before, source), afterBytes: tally(after, source),
      beforeFunctions: before.functions.filter(f => f.source === source).length,
      afterFunctions: after.functions.filter(f => f.source === source).length,
      addedFunctions: after.functions.filter(f => f.source === source && !previousIds.has(f.id)).length,
      removedFunctions: before.functions.filter(f => f.source === source && !nextIds.has(f.id)).length })),
    newComponentSummary: { count: newComponents.length, bytes: newComponents.reduce((sum, r) => sum + r.bytes, 0),
      existingFunctionsOnly: newComponents.filter(r => r.existingFunctionIds.length > 0 && r.newFunctionIds.length === 0).length,
      withNewFunctions: newComponents.filter(r => r.newFunctionIds.length > 0).length,
      unowned: newComponents.filter(r => r.functionIds.length === 0).length },
    // Keep complete aggregate counts, and only the 30 largest evidence rows.
    newComponentOwners: newComponents.sort((a, b) => b.bytes - a.bytes).slice(0, 30),
    limitations: 'Only enumerated Code/InstructionStream/bytecode/relocation/deopt components are attributed through direct closure/shared-function links. Unique components counted once; ambiguous sources and unattributed bytes stay explicit. Shallow bytes, not retained sizes; this does not prove a plateau or classify every native cache.' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [beforePath, afterPath, output] = process.argv.slice(2);
  if (!beforePath || !afterPath || !output) throw new Error('Usage: heap-code-owners.mjs BEFORE AFTER OUTPUT');
  const before = inspectCode(JSON.parse(readFileSync(beforePath, 'utf8')));
  const after = inspectCode(JSON.parse(readFileSync(afterPath, 'utf8')));
  const result = compareCode(before, after);
  writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
  process.stdout.write(JSON.stringify({ functions: result.functionCounts, bytes: result.totalComponentBytes, sources: result.bySource }, null, 2) + '\n');
}
