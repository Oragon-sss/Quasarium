import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareLOD, inspectLOD, releasedLOD } from './lod-inventory.mjs';

// Minimal V8 graph with minified constructors and real public Three fields.
function fixture() {
  const strings = [], nodes = [], edges = [], definitions = [];
  const intern = value => { strings.push(value); return strings.length - 1; };
  const add = (kind, name, links = []) => { definitions.push({ kind, name, links }); return definitions.length - 1; };
  const position = add(0, 'attribute'), index = add(0, 'attribute');
  const attributes = add(0, 'Object', [['property', 'position', position]]);
  const geometries = [];
  for (const uuid of ['low', 'medium', 'high']) {
    const type = add(1, 'SphereGeometry'), id = add(1, uuid);
    geometries.push(add(0, 'a', [['property', 'type', type], ['property', 'uuid', id], ['property', 'attributes', attributes], ['property', 'index', index]]));
  }
  add(0, 'Array', geometries.map((target, i) => ['element', i, target]));
  const body = add(1, 'earth'), data = add(0, 'Object', [['property', 'surfaceBodyId', body]]);
  const type = add(1, 'Mesh'), uuid = add(1, 'mesh-1');
  add(0, 'm', [['property', 'type', type], ['property', 'uuid', uuid], ['property', 'geometry', geometries[1]], ['property', 'userData', data]]);
  add(1, 'UtilityScript'); // A string is not an inspector instance.
  add(2, 'WebGLBuffer');
  for (let i = 0; i < definitions.length; i++) {
    const definition = definitions[i];
    nodes.push(definition.kind, intern(definition.name), i * 2 + 1, 24, definition.links.length);
    for (const [kind, name, target] of definition.links)
      edges.push(kind === 'property' ? 0 : 1, kind === 'property' ? intern(name) : name, target * 5);
  }
  return { snapshot: { meta: { node_fields: ['type', 'name', 'id', 'self_size', 'edge_count'],
    node_types: [['object', 'string', 'native']], edge_fields: ['type', 'name_or_index', 'to_node'],
    edge_types: [['property', 'element', 'weak']] } }, nodes, edges, strings };
}

test('finds all three LODs behind one mesh, not only the displayed geometry', () => {
  const value = inspectLOD(fixture());
  assert.deepEqual(value.pools, [{ geometries: ['low', 'medium', 'high'], owners: [{ body: 'earth', meshUUID: 'mesh-1' }] }]);
  assert.equal(value.uniquePoolGeometries, 3);
  assert.equal(value.geometryAttributeUpperBound, 2); // Shared attributes are counted once.
  assert.equal(value.native.WebGLBuffer, 1);
  assert.equal(value.markers.utilityScript, 0);
  assert.deepEqual(compareLOD(value, value, ['earth']), { validOwnership: true, samePools: true, sameMeshes: true, geometrySlotsStable: true, nativeBuffersWithinSlots: true });
});

test('rejects missing/duplicate owners and geometry or mesh replacements', () => {
  const first = inspectLOD(fixture()), after = structuredClone(first);
  assert.equal(compareLOD(first, after, ['earth', 'moon']).validOwnership, false);
  after.pools[0].owners.push({ body: 'earth', meshUUID: 'duplicate' });
  assert.equal(compareLOD(first, after, ['earth']).validOwnership, false);
  after.pools[0].owners.pop(); after.pools[0].geometries[1] = 'replacement';
  assert.equal(compareLOD(first, after, ['earth']).samePools, false);
  after.pools[0].owners[0].meshUUID = 'new-mesh';
  assert.equal(compareLOD(first, after, ['earth']).sameMeshes, false);
  after.native.WebGLBuffer = 3;
  assert.equal(compareLOD(first, after, ['earth']).nativeBuffersWithinSlots, false);
  after.geometryAttributeUpperBound++;
  assert.equal(compareLOD(first, after, ['earth']).geometrySlotsStable, false);
});

test('does not interpret weak links as array elements', () => {
  const graph = fixture();
  const element = graph.edges.findIndex((_, i) => i % 3 === 0 && graph.edges[i] === 1);
  graph.edges[element] = 2;
  assert.equal(inspectLOD(graph).pools.length, 0);
});

test('release gate rejects leftover meshes or native wrappers independently of the surface pools', () => {
  const empty = { counts: {}, native: {}, pools: [], uniquePoolGeometries: 0, markers: { utilityScript: 0, networkRecords: 0 } };
  assert.ok(Object.values(releasedLOD(empty)).every(Boolean));
  assert.equal(releasedLOD({ ...empty, counts: { Mesh: 1 } }).noSceneObjects, false);
  assert.equal(releasedLOD({ ...empty, native: { WebGLTexture: 1 } }).noNativeWrappers, false);
  assert.equal(releasedLOD(inspectLOD(fixture())).noSurfacePools, false);
});
