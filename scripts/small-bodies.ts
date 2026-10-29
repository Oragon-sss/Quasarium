import { createHash } from 'node:crypto';
import {
  celestialBodySchema,
  type CelestialBody,
  type FieldProvenance,
} from '../src/data/schema/celestialBody';

export const SMALL_SOURCE_ROOT = 'data/raw-snapshots/small-bodies-2026-10-29';
export const SMALL_BODY_SELECTION = [
  ['vesta', '4', 'Веста', 'Vesta', 'main_belt', 'MBA'],
  ['eros', '433', 'Эрос', 'Eros', 'near_earth', 'AMO'],
  ['bennu', '101955', 'Бенну', 'Bennu', 'near_earth', 'APO'],
  ['achilles', '588', 'Ахиллес', 'Achilles', 'trojan', 'TJN'],
  ['priamus', '884', 'Приам', 'Priamus', 'trojan', 'TJN'],
  ['chiron', '2060', 'Хирон', 'Chiron', 'centaur', 'CEN'],
  ['chariklo', '10199', 'Харикло', 'Chariklo', 'centaur', 'CEN'],
] as const;
export interface SmallManifest {
  retrievedAt: string;
  sources: Array<{ id: string; file: string; url: string; sha256: string }>;
}
export function verifySmallSources(manifest: SmallManifest, bytes: Record<string, Buffer>) {
  if (manifest.retrievedAt !== '2026-10-29') throw new Error('Unexpected small-body snapshot date');
  const ids = new Set<string>(),
    paths = new Set<string>();
  const result: Record<string, string> = {};
  for (const s of manifest.sources) {
    if (
      ids.has(s.id) ||
      paths.has(s.file) ||
      !/^[a-z0-9.-]+$/.test(s.file) ||
      !/^https:\/\/(?:ssd-api\.jpl|ssd\.jpl|cneos\.jpl|nssdc\.gsfc|science|www)\.nasa\.gov\//.test(s.url)
    )
      throw new Error('Invalid or duplicate small-body source');
    ids.add(s.id);
    paths.add(s.file);
    if (!bytes[s.file] || createHash('sha256').update(bytes[s.file]!).digest('hex') !== s.sha256)
      throw new Error(`Small-body source SHA mismatch: ${s.id}`);
    result[s.id] = bytes[s.file]!.toString('utf8');
  }
  for (const id of [
    ...SMALL_BODY_SELECTION.map((r) => `sbdb-${r[0]}`),
    'sample-trojan',
    'sample-near-earth',
    'sample-centaur',
    'sbdb-docs',
    'orbit-classes',
    'sbdb-query-docs',
    'sbdb-query-fields',
    'nasa-trojans',
    'nasa-nea',
    'nasa-asteroid-groups',
    'nasa-chariklo',
    'nasa-centaurs',
    'nasa-chiron',
  ])
    if (!ids.has(id)) throw new Error(`Missing small-body source ${id}`);
  if (ids.size !== 20) throw new Error('Unexpected small-body source set');
  const definitions = JSON.parse(result['sbdb-query-fields']!).info.field.orbit.list as Array<{
    name: string;
    units: string | null;
  }>;
  for (const [name, units] of [
    ['a', 'au'],
    ['e', null],
    ['i', 'deg'],
    ['om', 'deg'],
    ['w', 'deg'],
    ['ma', 'deg'],
    ['per', 'd'],
    ['epoch', 'TDB'],
  ] as const)
    if (!definitions.some((field) => field.name === name && field.units === units))
      throw new Error(`Sample unit definition drift: ${name}`);
  return result;
}
function finite(value: unknown): number {
  if (
    (typeof value !== 'string' && typeof value !== 'number') ||
    (typeof value === 'string' && !value.trim())
  )
    throw new Error('Missing numerical value');
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error('Invalid numerical value');
  return n;
}
export function buildSmallBodies(manifest: SmallManifest, files: Record<string, string>): CelestialBody[] {
  return SMALL_BODY_SELECTION.map(([id, designation, ru, en, group, orbitClass]) => {
    const api = JSON.parse(files[`sbdb-${id}`]!);
    if (
      api.signature.version !== '1.3' ||
      api.object.des !== designation ||
      api.object.orbit_class.code !== orbitClass ||
      api.orbit.equinox !== 'J2000'
    )
      throw new Error(`Small-body identity/class/frame drift: ${id}`);
    if (group === 'near_earth' && api.object.neo !== true) throw new Error('NEA membership drift');
    const source = manifest.sources.find((s) => s.id === `sbdb-${id}`)!;
    const provenance: FieldProvenance[] = [];
    const add = (field: string, note: string, uncertainty?: number) =>
      provenance.push({
        field,
        source: 'NASA/JPL SBDB — параметры малого тела',
        sourceUrl: source.url,
        retrievedAt: manifest.retrievedAt,
        note,
        ...(uncertainty === undefined ? {} : { uncertainty }),
      });
    const get = (name: string, units: string | null) => {
      const v = api.orbit.elements.find((e: { name: string }) => e.name === name);
      if (!v || v.units !== units) throw new Error(`Orbital units drift: ${id}/${name}`);
      return finite(v.value);
    };
    const orbit = {
      semiMajorAxisKm: get('a', 'au') * 149597870.7,
      eccentricity: get('e', null),
      inclinationDeg: get('i', 'deg'),
      orbitalPeriodDays: get('per', 'd'),
      longitudeOfAscendingNodeDeg: get('om', 'deg'),
      argumentOfPeriapsisDeg: get('w', 'deg'),
      meanAnomalyAtEpochDeg: get('ma', 'deg'),
      epoch: `JD ${api.orbit.epoch} TDB`,
      referenceFrame: 'Heliocentric mean ecliptic and equinox J2000 (IAU76/80)',
      epochJdTdb: finite(api.orbit.epoch),
    };
    for (const field of Object.keys(orbit))
      add(
        `orbit.${field}`,
        'Full-precision SBDB osculating set; source TDB epoch/equinox retained. AU ×149597870.7km. Kepler approximation, not a current ephemeris.',
      );
    const physical: CelestialBody['physical'] = {
      radiusKm: null,
      equatorialRadiusKm: null,
      polarRadiusKm: null,
      massKg: null,
      densityGCm3: null,
      surfaceGravityMs2: null,
      rotationPeriodHours: null,
      axialTiltDeg: null,
    };
    const diameter = api.phys_par?.find((v: { name: string }) => v.name === 'diameter');
    if (diameter) {
      if (diameter.units !== 'km') throw new Error(`Diameter unit drift: ${id}`);
      physical.radiusKm = finite(diameter.value) / 2;
      add(
        'physical.radiusKm',
        `SBDB effective diameter /2, not a measured spherical shape or a new literature assessment. Reference: ${diameter.ref ?? 'unspecified'}; ${diameter.notes ?? ''}`,
        diameter.sigma == null ? undefined : finite(diameter.sigma) / 2,
      );
    }
    add(
      'classification.groups',
      `SBDB orbit class ${orbitClass}${group === 'near_earth' ? ' and neo=true' : ''}; dynamical membership, not a surface composition.`,
    );
    const environment: CelestialBody['environment'] = {
      meanTemperatureK: null,
      minTemperatureK: null,
      maxTemperatureK: null,
      atmosphere: null,
      hasRings: null,
    };
    if (id === 'chariklo') {
      const rings = manifest.sources.find((s) => s.id === 'nasa-chariklo');
      if (!rings || !/\brings?\b/iu.test(files['nasa-chariklo']!))
        throw new Error('Missing Chariklo ring evidence');
      environment.hasRings = true;
      provenance.push({
        field: 'environment.hasRings',
        source: 'NASA — кольца Харикло',
        sourceUrl: rings.url,
        retrievedAt: manifest.retrievedAt,
        note: 'Confirmed ring system; rings not visualized in E4.',
      });
    }
    const todo = Object.entries({ physical, environment }).flatMap(([prefix, block]) =>
      Object.entries(block)
        .filter(([, v]) => v === null)
        .map(([key]) => `TODO(data): ${prefix}.${key} — not adopted in E4; no guessed value.`),
    );
    todo.push(
      'TODO(data): satellites — outside this planet/dwarf moon census; membership not assessed.',
      'TODO(data): highlights — editorial review remains open.',
    );
    return celestialBodySchema.parse({
      id,
      kind: 'small_body',
      parentId: 'sun',
      names: { ru, en, designation, aliases: [designation, `${designation} ${en}`] },
      classification: { groups: [group] },
      physical,
      orbit,
      environment,
      satellites: null,
      highlights: [],
      presentation: {
        defaultTextureSet: 'placeholder',
        accentColor: group === 'near_earth' ? '#82b5b0' : group === 'trojan' ? '#c2a482' : '#a29ba8',
      },
      provenance,
      todo,
    });
  });
}
export interface SampleOrbit {
  designation: string;
  name: string;
  semiMajorAxisKm: number;
  eccentricity: number;
  inclinationDeg: number;
  longitudeOfAscendingNodeDeg: number;
  argumentOfPeriapsisDeg: number;
  meanAnomalyAtEpochDeg: number;
  orbitalPeriodDays: number;
  epochJdTdb: number;
}
export function buildSmallSamples(manifest: SmallManifest, files: Record<string, string>) {
  const selected = new Set<string>(SMALL_BODY_SELECTION.map((r) => r[1]));
  return ['trojan', 'near-earth', 'centaur'].map((group) => {
    const id = `sample-${group}`,
      api = JSON.parse(files[id]!);
    const sourceURL = new URL(manifest.sources.find((s) => s.id === id)!.url);
    if (
      api.signature.version !== '1.0' ||
      sourceURL.searchParams.get('sb-kind') !== 'a' ||
      sourceURL.searchParams.get('sort') !== 'spkid' ||
      sourceURL.searchParams.get('limit') !== '128' ||
      sourceURL.searchParams.get('full-prec') !== '1' ||
      (group === 'near-earth'
        ? sourceURL.searchParams.get('sb-group') !== 'neo'
        : sourceURL.searchParams.get('sb-class') !== (group === 'trojan' ? 'TJN' : 'CEN'))
    )
      throw new Error('Unexpected sample source contract');
    if (
      !Array.isArray(api.fields) ||
      !Array.isArray(api.data) ||
      api.data.length < 1 ||
      api.data.length > 128
    )
      throw new Error(`Invalid bounded sample ${group}`);
    const fields: string[] = api.fields;
    if (
      new Set(fields).size !== fields.length ||
      !fields.includes('spkid') ||
      !/^\d+$/.test(String(api.count)) ||
      Number(api.count) < api.data.length
    )
      throw new Error('Sample metadata drift');
    for (const field of ['pdes', 'full_name', 'class', 'a', 'e', 'i', 'om', 'w', 'ma', 'per', 'epoch'])
      if (!fields.includes(field)) throw new Error(`Missing sample column ${field}`);
    const seen = new Set<string>();
    const records: SampleOrbit[] = [];
    let lastSpk = 0;
    for (const row of api.data) {
      if (row.length !== fields.length) throw new Error('Sample row width differs');
      const data = Object.fromEntries(fields.map((f, i) => [f, row[i]]));
      const spk = finite(data.spkid);
      if (!Number.isSafeInteger(spk) || spk <= lastSpk) throw new Error('Sample identity ordering drift');
      lastSpk = spk;
      if (seen.has(data.pdes)) throw new Error('Duplicate population identity');
      seen.add(data.pdes);
      if (
        !(
          group === 'trojan' ? ['TJN'] : group === 'centaur' ? ['CEN'] : ['IEO', 'ATE', 'APO', 'AMO']
        ).includes(data.class)
      )
        throw new Error(`Population class drift ${group}/${data.class}`);
      const e = finite(data.e),
        a = finite(data.a),
        per = finite(data.per),
        i = finite(data.i);
      if (e < 0 || e >= 1 || a <= 0 || per <= 0 || i < 0 || i > 180)
        throw new Error('Unsupported population orbit');
      const record = {
        designation: data.pdes,
        name: data.full_name.trim(),
        semiMajorAxisKm: a * 149597870.7,
        eccentricity: e,
        inclinationDeg: i,
        longitudeOfAscendingNodeDeg: finite(data.om),
        argumentOfPeriapsisDeg: finite(data.w),
        meanAnomalyAtEpochDeg: finite(data.ma),
        orbitalPeriodDays: per,
        epochJdTdb: finite(data.epoch),
      };
      if (!selected.has(data.pdes)) records.push(record);
    }
    return {
      id: group,
      retrievedAt: manifest.retrievedAt,
      sourceUrl: manifest.sources.find((s) => s.id === id)!.url,
      returnedCount: api.data.length,
      totalMatchingAtSource: String(api.count),
      records,
    };
  });
}
