import { readFileSync, writeFileSync } from 'node:fs';

const [firstPath, secondPath, output] = process.argv.slice(2);
if (!firstPath || !secondPath || !output) throw new Error('Usage: heap-diff.mjs BEFORE AFTER SUMMARY.json');
const before = JSON.parse(readFileSync(firstPath, 'utf8'));
const after = JSON.parse(readFileSync(secondPath, 'utf8'));
function decode(snapshot) {
  const fields = snapshot.snapshot.meta.node_fields, width = fields.length;
  const names = Object.fromEntries(fields.map((field, index) => [field, index]));
  const types = snapshot.snapshot.meta.node_types[names.type];
  const nodes = [];
  for (let offset = 0; offset < snapshot.nodes.length; offset += width) {
    nodes.push({ id: snapshot.nodes[offset + names.id], type: types[snapshot.nodes[offset + names.type]],
      name: snapshot.strings[snapshot.nodes[offset + names.name]], size: snapshot.nodes[offset + names.self_size],
      edges: snapshot.nodes[offset + names.edge_count] });
  }
  return { nodes, width };
}
const base = decode(before), current = decode(after), oldIds = new Set(base.nodes.map(node => node.id));
function diagnosticMarkers(nodes) {
  return {
    utilityScriptObjects: nodes.filter(node => node.type === 'object' && node.name === 'UtilityScript').length,
    inspectorResourceRecords: nodes.filter(node => node.type === 'native' && node.name === 'blink::NetworkResourcesData::ResourceData').length,
  };
}
function totals(nodes) {
  const result = new Map();
  for (const node of nodes) {
    const key = `${node.type}:${node.name.slice(0, 100)}`;
    const value = result.get(key) ?? { type: node.type, name: node.name.slice(0, 100), count: 0, bytes: 0 };
    value.count++; value.bytes += node.size; result.set(key, value);
  }
  return result;
}
const beforeTotals = totals(base.nodes), afterTotals = totals(current.nodes);
const netGrowth = [...new Set([...beforeTotals.keys(), ...afterTotals.keys()])].map(key => {
  const previous = beforeTotals.get(key), value = afterTotals.get(key) ?? { ...previous, count: 0, bytes: 0 };
  return { ...value, countDelta: value.count - (previous?.count ?? 0), bytesDelta: value.bytes - (previous?.bytes ?? 0) };
}).sort((a, b) => b.bytesDelta - a.bytesDelta);
const typeDeltas = [...new Set(netGrowth.map(group => group.type))].map(type => ({ type,
  countDelta: netGrowth.filter(group => group.type === type).reduce((sum, group) => sum + group.countDelta, 0),
  bytesDelta: netGrowth.filter(group => group.type === type).reduce((sum, group) => sum + group.bytesDelta, 0) }));
const groups = new Map();
for (let index = 0; index < current.nodes.length; index++) {
  const node = current.nodes[index];
  if (oldIds.has(node.id)) continue;
  const key = `${node.type}:${node.name.slice(0, 100)}`;
  if (!groups.has(key)) groups.set(key, { type: node.type, name: node.name.slice(0, 100), count: 0, bytes: 0, indices: [] });
  const group = groups.get(key); group.count++; group.bytes += node.size;
  if (group.indices.length < 3) group.indices.push(index);
}
const fields = after.snapshot.meta.edge_fields, edgeWidth = fields.length;
const typeIndex = fields.indexOf('type'), targetIndex = fields.indexOf('to_node'), nameIndex = fields.indexOf('name_or_index');
const edgeTypes = after.snapshot.meta.edge_types[typeIndex], incoming = Array.from({ length: current.nodes.length }, () => []);
let edgeOffset = 0;
for (let parent = 0; parent < current.nodes.length; parent++) {
  for (let edge = 0; edge < current.nodes[parent].edges; edge++, edgeOffset += edgeWidth) {
    const type = edgeTypes[after.edges[edgeOffset + typeIndex]];
    if (type === 'weak') continue;
    const target = after.edges[edgeOffset + targetIndex] / current.width;
    const rawName = after.edges[edgeOffset + nameIndex];
    const name = type === 'element' || type === 'hidden' ? String(rawName) : after.strings[rawName];
    incoming[target].push({ parent, edge: `${type}:${name}`.slice(0, 100) });
  }
}
function pathToRoot(start) {
  const queue = [start], visited = new Map([[start, null]]);
  let root = null;
  for (let cursor = 0; cursor < queue.length && cursor < 100000; cursor++) {
    const index = queue[cursor];
    if (index === 0) { root = index; break; }
    for (const link of incoming[index]) {
      if (visited.has(link.parent)) continue;
      visited.set(link.parent, { child: index, edge: link.edge }); queue.push(link.parent);
    }
  }
  if (root === null) return ['No strong root found within search cap'];
  const path = [];
  while (root !== start) {
    const link = visited.get(root), node = current.nodes[root];
    path.push(`${node.type}:${node.name.slice(0, 80)} --${link.edge}-->`); root = link.child;
  }
  path.push(`${current.nodes[start].type}:${current.nodes[start].name.slice(0, 80)}`);
  return path;
}
// Include small native GPU/Performance groups even below the top-35 byte cut.
const growing = [...groups.values()].sort((a, b) => b.bytes - a.bytes).filter((group, index) => index < 35 || /WebGLProgram|PerformanceLongAnimationFrameTiming/.test(group.name)).map(group => ({
  ...group, paths: group.indices.map(pathToRoot), indices: undefined }));
const summary = { firstPath, secondPath, beforeNodes: base.nodes.length, afterNodes: current.nodes.length,
  beforeBytes: base.nodes.reduce((sum, node) => sum + node.size, 0), afterBytes: current.nodes.reduce((sum, node) => sum + node.size, 0),
  note: 'New surviving node IDs and shallow bytes, not dominator retained sizes. Excludes weak edges; shortest strong paths may be diagnostic roots. Net growth compares class totals, including replacement objects.',
  diagnosticMarkers: { before: diagnosticMarkers(base.nodes), after: diagnosticMarkers(current.nodes) },
  typeDeltas, netGrowth: netGrowth.slice(0, 50), growing };
writeFileSync(output, JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify(summary.netGrowth.slice(0, 20), null, 2));
