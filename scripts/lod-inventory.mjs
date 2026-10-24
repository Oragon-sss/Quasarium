// Offline heap inspection only. No application/renderer object is exposed.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function inspectLOD(heap) {
  const meta = heap.snapshot.meta, nf = meta.node_fields, ef = meta.edge_fields;
  const nw = nf.length, ew = ef.length;
  const ni = nf.indexOf('name'), ti = nf.indexOf('type'), ei = nf.indexOf('edge_count');
  const et = ef.indexOf('type'), en = ef.indexOf('name_or_index'), to = ef.indexOf('to_node');
  const kinds = meta.node_types[ti], edgeKinds = meta.edge_types[et];
  const objects = new Map(), native = {}, markers = { utilityScript: 0, networkRecords: 0 };
  let cursor = 0;
  for (let offset = 0; offset < heap.nodes.length; offset += nw) {
    const kind = kinds[heap.nodes[offset + ti]], name = heap.strings[heap.nodes[offset + ni]];
    const count = heap.nodes[offset + ei], props = new Map(), elements = [];
    if (kind === 'native' && /^WebGL(Buffer|Program|Shader|Texture)$/.test(name)) native[name] = (native[name] ?? 0) + 1;
    if (kind === 'object' && name === 'UtilityScript') markers.utilityScript++;
    if (kind === 'native' && name === 'blink::NetworkResourcesData::ResourceData') markers.networkRecords++;
    for (let i = 0; i < count; i++, cursor += ew) {
      if (kind !== 'object') continue;
      const type = edgeKinds[heap.edges[cursor + et]], target = heap.edges[cursor + to];
      if (type === 'property') props.set(heap.strings[heap.edges[cursor + en]], target);
      if (type === 'element') elements.push({ index: heap.edges[cursor + en], target });
    }
    if (kind === 'object') objects.set(offset, { name, props, elements });
  }
  function string(offset) {
    if (offset === undefined) return undefined;
    // Three's public type/uuid/body-id fields must really be string nodes.
    const kind = kinds[heap.nodes[offset + ti]];
    return kind === 'string' ? heap.strings[heap.nodes[offset + ni]] : undefined;
  }
  const typed = new Map(), counts = {};
  for (const [offset, object] of objects) {
    const type = string(object.props.get('type')), uuid = string(object.props.get('uuid'));
    if (!type || !uuid) continue;
    typed.set(offset, { type, uuid }); counts[type] = (counts[type] ?? 0) + 1;
  }
  const pools = [];
  for (const [offset, object] of objects) {
    if (object.name !== 'Array' || object.elements.length !== 3) continue;
    const elements = [...object.elements].sort((a, b) => a.index - b.index);
    if (!elements.every((e, i) => e.index === i && typed.get(e.target)?.type === 'SphereGeometry')) continue;
    if (new Set(elements.map(e => e.target)).size !== 3) continue;
    pools.push({ offset, geometries: elements.map(e => typed.get(e.target).uuid), targets: elements.map(e => e.target), owners: [] });
  }
  for (const [offset, identity] of typed) {
    if (identity.type !== 'Mesh') continue;
    const mesh = objects.get(offset), userData = objects.get(mesh.props.get('userData'));
    const body = string(userData?.props.get('surfaceBodyId'));
    if (!body || body === 'sun' || body === 'earth-clouds') continue;
    const geometry = mesh.props.get('geometry');
    for (const pool of pools) if (pool.targets.includes(geometry)) pool.owners.push({ body, meshUUID: identity.uuid });
  }
  // Each non-interleaved index/vertex attribute can acquire at most one WebGL
  // buffer per renderer context. Count backing attribute objects, not VRAM.
  const geometryAttributes = new Set(), unsupported = [];
  for (const [offset, identity] of typed) {
    if (!identity.type.endsWith('Geometry')) continue;
    const geometry = objects.get(offset), attributes = objects.get(geometry.props.get('attributes'));
    const candidates = [...(attributes?.props.values() ?? []), geometry.props.get('index')];
    for (const target of candidates) {
      const attribute = objects.get(target);
      if (!attribute) continue;
      if (attribute.props.has('data')) unsupported.push(identity.uuid);
      geometryAttributes.add(target);
    }
  }
  const publicPools = pools.map(({ geometries, owners }) => ({ geometries, owners }));
  return { native, markers, counts, pools: publicPools,
    geometryAttributeUpperBound: geometryAttributes.size,
    unsupportedInterleavedGeometries: [...new Set(unsupported)],
    uniquePoolGeometries: new Set(publicPools.flatMap(pool => pool.geometries)).size };
}

export function compareLOD(before, after, expectedBodies) {
  const signature = state => state.pools.map(pool => pool.owners.map(o => o.body).sort().join(',') + ':' + pool.geometries.join(':')).sort();
  function valid(state) {
    const owners = state.pools.flatMap(pool => pool.owners.map(owner => owner.body));
    return state.pools.length === expectedBodies.length && state.uniquePoolGeometries === expectedBodies.length * 3
      && state.pools.every(pool => pool.owners.length === 1)
      && JSON.stringify([...owners].sort()) === JSON.stringify([...expectedBodies].sort());
  }
  return { validOwnership: valid(before) && valid(after),
    samePools: JSON.stringify(signature(before)) === JSON.stringify(signature(after)),
    sameMeshes: JSON.stringify(before.pools.flatMap(p => p.owners.map(o => `${o.body}:${o.meshUUID}`)).sort())
      === JSON.stringify(after.pools.flatMap(p => p.owners.map(o => `${o.body}:${o.meshUUID}`)).sort()),
    geometrySlotsStable: before.geometryAttributeUpperBound === after.geometryAttributeUpperBound,
    nativeBuffersWithinSlots: [before, after].every(state => state.unsupportedInterleavedGeometries.length === 0
      && state.geometryAttributeUpperBound > 0 && (state.native.WebGLBuffer ?? 0) <= state.geometryAttributeUpperBound) };
}

export function releasedLOD(state) {
  return { noSceneObjects: Object.values(state.counts).every(count => count === 0),
    noSurfacePools: state.pools.length === 0 && state.uniquePoolGeometries === 0,
    noNativeWrappers: Object.values(state.native).every(count => count === 0),
    noDiagnosticMarkers: state.markers.utilityScript === 0 && state.markers.networkRecords === 0 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [beforePath, afterPath, output] = process.argv.slice(2);
  if (!beforePath || !afterPath || !output) throw Error('Usage: lod-inventory.mjs BEFORE AFTER OUTPUT');
  if (beforePath === '--released') {
    const state = inspectLOD(JSON.parse(readFileSync(afterPath, 'utf8')));
    const result = { state, gate: releasedLOD(state),
      limitations: 'Checks only the inspected target/isolate after document exit. Not React unmount instrumentation, process-wide BFCache eviction, or driver VRAM accounting.' };
    writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
    process.stdout.write(JSON.stringify(result) + '\n');
    process.exit(Object.values(result.gate).every(Boolean) ? 0 : 1);
  }
  const expectedBodies = readdirSync('src/data/bodies').filter(name => name.endsWith('.json'))
    .map(name => JSON.parse(readFileSync(`src/data/bodies/${name}`, 'utf8')))
    .filter(body => body.kind !== 'star').map(body => body.id);
  const before = inspectLOD(JSON.parse(readFileSync(beforePath, 'utf8')));
  const after = inspectLOD(JSON.parse(readFileSync(afterPath, 'utf8')));
  const result = { before, after, expectedBodies, gate: compareLOD(before, after, expectedBodies),
    limitations: 'Structural ownership and fixed UUID pools, not dominator retained bytes, driver VRAM, or proof about unvisited devices.' };
  writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
  process.stdout.write(JSON.stringify({ before: before.counts, after: after.counts, pools: after.pools.length }) + '\n');
  if (Object.values(result.gate).some(value => !value)) process.exitCode = 1;
}
