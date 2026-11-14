import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import {
  celestialBodySchema,
  type CelestialBody,
  type FieldProvenance,
} from '../src/data/schema/celestialBody';
import { loadSatelliteParameters, PARAMETER_URLS } from './satellite-parameters';
import { tdbCalendarJd } from './neptune-moons';

export const LEGACY_ORBIT_ROOT = 'data/raw-snapshots/p1-02b-legacy-orbits-2026-11-14';
export const LEGACY_ORBIT_ROWS = {
  moon: ['301', 'DE405/LE405', 'ecliptic'],
  phobos: ['401', 'MAR099', 'Laplace'],
  deimos: ['402', 'MAR099', 'Laplace'],
  io: ['501', 'JUP365', 'Laplace'],
  europa: ['502', 'JUP365', 'Laplace'],
  ganymede: ['503', 'JUP365', 'Laplace'],
  callisto: ['504', 'JUP365', 'Laplace'],
  titan: ['606', 'SAT441', 'Laplace'],
  enceladus: ['602', 'SAT441', 'Laplace'],
  rhea: ['605', 'SAT441', 'Laplace'],
  dione: ['604', 'SAT441', 'Laplace'],
  iapetus: ['608', 'SAT441', 'Laplace'],
  miranda: ['705', 'URA182', 'equatorial'],
  ariel: ['701', 'URA182', 'equatorial'],
  titania: ['703', 'URA182', 'equatorial'],
  oberon: ['704', 'URA182', 'equatorial'],
} as const;
export const LEGACY_ORBIT_IDS = Object.keys(LEGACY_ORBIT_ROWS) as Array<keyof typeof LEGACY_ORBIT_ROWS>;
const poleUrl = 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc';
const obsoleteAngles =
  'TODO(data): orbit.longitudeOfAscendingNodeDeg, argumentOfPeriapsisDeg, meanAnomalyAtEpochDeg — the mean-elements table publishes only a, e, i and P';
type Source = {
  id: string;
  file: string;
  sha256: string;
  role: string;
  bodyId?: string;
  url?: string;
  accepted?: boolean;
};

export function verifyLegacyOrbitSources() {
  const manifest = JSON.parse(readFileSync(`${LEGACY_ORBIT_ROOT}/manifest.json`, 'utf8')) as {
    sources: Source[];
  };
  const expected = [
    'pck00011.tpc',
    ...LEGACY_ORBIT_IDS.flatMap((id) => [`${id}-before.json`, `${LEGACY_ORBIT_ROWS[id][0]}.txt`]),
  ];
  if (manifest.sources.length !== 33 || new Set(manifest.sources.map((s) => s.file)).size !== 33)
    throw new Error('Legacy orbit manifest scope');
  for (const file of expected) {
    const source = manifest.sources.filter((s) => s.file === file);
    if (
      source.length !== 1 ||
      !/^[a-f0-9]{64}$/.test(source[0]!.sha256) ||
      createHash('sha256')
        .update(readFileSync(`${LEGACY_ORBIT_ROOT}/${file}`))
        .digest('hex') !== source[0]!.sha256
    )
      throw new Error(`Legacy orbit source integrity ${file}`);
    if (
      file.endsWith('.txt') &&
      (source[0]!.role !== 'horizons' ||
        source[0]!.accepted !== true ||
        !source[0]!.url?.startsWith('https://ssd.jpl.nasa.gov/api/horizons.api?'))
    )
      throw new Error(`Unaccepted legacy direction source ${file}`);
  }
  for (const file of readdirSync(LEGACY_ORBIT_ROOT))
    if (!['README.md', 'manifest.json', ...expected].includes(file))
      throw new Error(`Unregistered legacy source ${file}`);
  const pck = readFileSync(`${LEGACY_ORBIT_ROOT}/pck00011.tpc`);
  if (
    createHash('sha256').update(pck).digest('hex') !==
    '3dff7b1dbeceaa01f25467767d3fa25816051c85d162d1edf04acb310ee28bb1'
  )
    throw new Error('Legacy Uranus PCK integrity');
  for (const [file, sha] of [
    ['elements.html', '52c7f383c284bc9300fd151758d1df80c43993e3d1b1a1143554430c80032ed5'],
    ['physical.html', '9a9c004d950923ea368a8c4815d813c9c232c332d1586402a23b15d9581370d1'],
  ])
    if (
      createHash('sha256')
        .update(readFileSync(`data/raw-snapshots/e5c-parameters-2026-11-12/${file}`))
        .digest('hex') !== sha
    )
      throw new Error(`Legacy parameter integrity ${file}`);
  return pck.toString('utf8');
}

/** Fixed oriented URA182 adapter: regular motion is antipodal to the IAU north pole. */
export function legacyUranusPole(pck: string) {
  const value = (key: string) => {
    const block = pck
      .split('\\begindata')
      .slice(1)
      .map((s) => s.split('\\begintext')[0])
      .join('\n');
    const m = new RegExp(`BODY799_POLE_${key}\\s*=\\s*\\(\\s*([+-]?[\\d.]+)\\s+0\\.\\s+0\\.`).exec(block);
    if (!m) throw new Error(`Legacy Uranus PCK pole ${key}`);
    return Number(m[1]);
  };
  return { ra: Number(((value('RA') + 180) % 360).toFixed(6)), dec: -value('DEC') };
}

export function buildLegacyMoonOrbits(): CelestialBody[] {
  const pck = verifyLegacyOrbitSources();
  const pole = legacyUranusPole(pck),
    params = loadSatelliteParameters();
  return LEGACY_ORBIT_IDS.map((id) => {
    const before = celestialBodySchema.parse(
      JSON.parse(readFileSync(`${LEGACY_ORBIT_ROOT}/${id}-before.json`, 'utf8')),
    );
    if (before.id !== id || before.kind !== 'moon') throw new Error(`Legacy baseline identity ${id}`);
    const row = params.records.find((r) => r.id === id);
    const [code, model, frame] = LEGACY_ORBIT_ROWS[id];
    if (!row || row.orbits.length !== 1) throw new Error(`Legacy row alternatives ${id}`);
    const o = row.orbits[0]!;
    if (o.code !== code || o.model !== model || o.frame !== frame || o.epochTdb !== '2000-01-01.5')
      throw new Error(`Legacy orbit source row drift ${id}`);
    if (frame === 'Laplace' && (o.poleRaDeg === null || o.poleDecDeg === null))
      throw new Error(`Legacy missing Laplace pole ${id}`);
    const orbit: NonNullable<CelestialBody['orbit']> = {
      semiMajorAxisKm: o.aKm,
      eccentricity: o.e,
      inclinationDeg: o.inclinationDeg,
      orbitalPeriodDays: o.periodDays,
      longitudeOfAscendingNodeDeg: o.nodeDeg,
      argumentOfPeriapsisDeg: o.periapsisDeg,
      meanAnomalyAtEpochDeg: Object.is(o.meanAnomalyDeg, -0) ? 0 : o.meanAnomalyDeg,
      epoch: o.epochTdb,
      epochJdTdb: tdbCalendarJd(o.epochTdb),
      referenceFrame:
        frame === 'Laplace'
          ? 'JPL local Laplace plane; node on ICRF equator'
          : frame === 'equatorial'
            ? 'Uranus equatorial plane; oriented PCK00011 antipode; node on ICRF equator'
            : 'mean ecliptic and equinox of J2000',
      ...(frame === 'Laplace'
        ? { framePoleRaDeg: o.poleRaDeg!, framePoleDecDeg: o.poleDecDeg! }
        : frame === 'equatorial'
          ? { framePoleRaDeg: pole.ra, framePoleDecDeg: pole.dec }
          : {}),
    };
    const provenance: FieldProvenance[] = Object.keys(orbit).map((field) => {
      const pckField = frame === 'equatorial' && field.startsWith('framePole');
      return {
        field: `orbit.${field}`,
        source: pckField
          ? 'NAIF PCK00011 + independent Horizons oriented-plane check'
          : `JPL mean satellite elements ${model}`,
        sourceUrl: pckField ? poleUrl : PARAMETER_URLS.elements,
        retrievedAt: pckField ? '2026-10-29' : '2026-11-12',
        note: `JPL code ${code}; complete frozen ${model} mean-element row, 2000-01-01.5 TDB = JD2451545. ${frame === 'Laplace' ? 'Published ICRF Laplace pole used directly; node origin at plane intersection with ICRF equator.' : frame === 'equatorial' ? 'Fixed oriented pole RA77.311 Dec+15.175, antipode of IAU north pole; positive period follows independent Horizons r cross v direction.' : 'J2000 ecliptic row is not rotated into a planetary plane.'} Rounded mean educational orbit; neither precise positions/phases at epoch nor current ephemerides are promised. No precession, perturbations or resonant dynamics. Source e=0 is rounded, no assumption of exact circularity. Physical/environmental fields unchanged.`,
      };
    });
    if (before.todo.filter((t) => t === obsoleteAngles).length !== 1)
      throw new Error(`Legacy angle TODO baseline drift ${id}`);
    return celestialBodySchema.parse({
      ...before,
      orbit,
      provenance: [...before.provenance.filter((p) => !p.field.startsWith('orbit.')), ...provenance],
      todo: before.todo.filter((t) => t !== obsoleteAngles),
    });
  });
}
