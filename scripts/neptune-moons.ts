import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  celestialBodySchema,
  type CelestialBody,
  type FieldProvenance,
} from '../src/data/schema/celestialBody';
import { loadSatelliteParameters, PARAMETER_URLS, type SatelliteParameters } from './satellite-parameters';
import type { SatelliteCatalogue } from '../src/data/schema/satelliteCatalogue';
export const NEPTUNE_ROOT = 'data/raw-snapshots/e5c2-neptune-2026-11-12';
const poleUrl = 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc';
const names: Record<string, string> = {
  Nereid: 'Нереида',
  Naiad: 'Наяда',
  Thalassa: 'Таласса',
  Despina: 'Деспина',
  Galatea: 'Галатея',
  Larissa: 'Ларисса',
  Proteus: 'Протей',
  Halimede: 'Галимеда',
  Psamathe: 'Псамафа',
  Sao: 'Сао',
  Laomedeia: 'Лаомедея',
  Neso: 'Несо',
  Hippocamp: 'Гиппокамп',
};

/** Gregorian calendar arithmetic only: the input already is a TDB calendar label. */
export function tdbCalendarJd(epoch: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(\.\d+)?$/.exec(epoch);
  if (!m) throw new Error('Unknown TDB calendar');
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000 + 2440587.5 + Number(m[4] ?? 0);
}
export function neptuneEpochPole(pck: string) {
  const value = (key: string) => {
    const m = new RegExp(`\\b${key}\\s*=\\s*\\(\\s*([+-]?[\\d.]+)`).exec(pck);
    if (!m) throw new Error(`Missing PCK term: ${key}`);
    return Number(m[1]);
  };
  const angle = (value('BODY8_NUT_PREC_ANGLES') * Math.PI) / 180;
  return {
    ra: value('BODY899_POLE_RA') + value('BODY899_NUT_PREC_RA') * Math.sin(angle),
    dec: value('BODY899_POLE_DEC') + value('BODY899_NUT_PREC_DEC') * Math.cos(angle),
  };
}
export function verifyNeptuneSources() {
  const manifest = JSON.parse(readFileSync(`${NEPTUNE_ROOT}/manifest.json`, 'utf8')) as {
    sources: Array<{ file: string; sha256: string }>;
  };
  const files = ['801.txt', '802.txt', '803.txt', '810.txt', 'pck00011.tpc', 'triton-before.json'];
  if (manifest.sources.length !== files.length) throw new Error('Unexpected Neptune source manifest');
  for (const file of files) {
    const entry = manifest.sources.filter((s) => s.file === file);
    if (
      entry.length !== 1 ||
      createHash('sha256')
        .update(readFileSync(`${NEPTUNE_ROOT}/${file}`))
        .digest('hex') !== entry[0]!.sha256
    )
      throw new Error(`Neptune source integrity: ${file}`);
  }
}
export function buildNeptuneMoons(): CelestialBody[] {
  verifyNeptuneSources();
  const parameters = loadSatelliteParameters();
  const catalogue = JSON.parse(
    readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8'),
  ) as SatelliteCatalogue;
  const moons = catalogue.satellites.filter((s) => s.parentId === 'neptune');
  if (moons.length !== 16) throw new Error('Neptune identity scope changed');
  const pole = neptuneEpochPole(readFileSync(`${NEPTUNE_ROOT}/pck00011.tpc`, 'utf8'));
  return moons.map((s) => {
    const row = parameters.records.find((r) => r.id === s.id)!;
    if (row.orbits.length !== 1) throw new Error(`Unreviewed Neptune orbit alternatives: ${s.id}`);
    const o = row.orbits[0]!;
    const equatorial = o.frame === 'equatorial';
    if (
      (equatorial && o.epochTdb !== '2000-01-01.5') ||
      (!equatorial && (o.frame !== 'ecliptic' || o.epochTdb !== '2020-01-01.0'))
    )
      throw new Error('Unreviewed Neptune frame/epoch');
    const orbit = {
      semiMajorAxisKm: o.aKm,
      eccentricity: o.e,
      inclinationDeg: o.inclinationDeg,
      orbitalPeriodDays: o.periodDays,
      longitudeOfAscendingNodeDeg: o.nodeDeg,
      argumentOfPeriapsisDeg: o.periapsisDeg,
      meanAnomalyAtEpochDeg: o.meanAnomalyDeg,
      epoch: o.epochTdb,
      referenceFrame: equatorial
        ? 'Neptune equator, PCK00011 pole frozen at J2000; node on ICRF equator'
        : 'mean ecliptic and equinox of J2000',
      epochJdTdb: tdbCalendarJd(o.epochTdb),
      ...(equatorial ? { framePoleRaDeg: pole.ra, framePoleDecDeg: pole.dec } : {}),
    };
    const provenance: FieldProvenance[] = Object.keys(orbit).map((field) => ({
      field: `orbit.${field}`,
      source: `JPL mean elements ${o.model}${field.startsWith('framePole') ? ' + NAIF PCK00011' : ''}`,
      sourceUrl: field.startsWith('framePole') ? poleUrl : PARAMETER_URLS.elements,
      retrievedAt: field.startsWith('framePole') ? '2026-10-29' : '2026-11-12',
      note:
        field === 'eccentricity' && o.e === 0
          ? 'Published e=0 at table precision; not proof of an exactly circular physical orbit. Rounded mean elements, not a precise ephemeris.'
          : field.startsWith('framePole')
            ? 'PCK Neptune RA=299.36+0.70 sin(N), Dec=43.46-0.51 cos(N), N=357.85deg at J2000. Fixed evaluated plane, not time-varying SPICE orientation.'
            : `Source row code ${o.code}, ${o.model}; angles unchanged, node origin on ICRF equator. Mean orbit for education, NOT precise/current ephemeris. Gregorian TDB calendar converted to JD without UTC/leap-second conversion.`,
    }));
    if (s.id === 'triton') {
      const body = JSON.parse(readFileSync(`${NEPTUNE_ROOT}/triton-before.json`, 'utf8')) as CelestialBody;
      body.orbit = orbit;
      body.provenance = [...body.provenance.filter((p) => !p.field.startsWith('orbit.')), ...provenance];
      body.todo = body.todo.filter((t) => !t.startsWith('TODO(data): orbit.'));
      return celestialBodySchema.parse(body);
    }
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
    for (const field of ['radiusKm', 'densityGCm3'] as const) {
      const m = row.physical?.[field] ?? null;
      if (m && !m.upperLimit && m.value > 0) {
        physical[field] = m.value;
        provenance.push({
          field: `physical.${field}`,
          source: 'JPL satellite physical parameters',
          sourceUrl: PARAMETER_URLS.physical,
          retrievedAt: '2026-11-12',
          ...(m.sigma !== null ? { uncertainty: m.sigma } : {}),
          note:
            field === 'radiusKm'
              ? 'Volume-equivalent radius, not a measured spherical shape.'
              : 'JPL derived density; not an independent measurement.',
        });
      }
    }
    const unknown = Object.entries(physical)
      .filter(([, v]) => v === null)
      .map(([k]) => `physical.${k}`)
      .join(', ');
    return celestialBodySchema.parse({
      id: s.id,
      kind: 'moon',
      parentId: 'neptune',
      names: {
        ru: names[s.iauName ?? ''] ?? s.designations[0] ?? s.iauName!,
        en: s.iauName ?? s.designations[0]!,
        aliases: s.designations,
        ...(!s.iauName ? { designation: s.designations[0]! } : {}),
      },
      physical,
      orbit,
      environment: {
        meanTemperatureK: null,
        minTemperatureK: null,
        maxTemperatureK: null,
        atmosphere: null,
        hasRings: null,
      },
      satellites: null,
      highlights: [],
      presentation: { defaultTextureSet: s.id },
      provenance,
      todo: [
        `TODO(data): ${unknown} — no accepted measurement/definition in this package; GM limits are not masses, no assumed spin or shape`,
        'TODO(data): environment.meanTemperatureK, minTemperatureK, maxTemperatureK, atmosphere, hasRings — not established by the selected numerical sources',
        'TODO(data): highlights — editorial claims require citations',
      ],
    });
  });
}
export function neptuneVectorNumbers(code: string) {
  const text = readFileSync(`${NEPTUNE_ROOT}/${code}.txt`, 'utf8');
  if (
    !text.includes('Center body name: Neptune (899)') ||
    !text.includes('Reference frame : ICRF') ||
    !text.includes('Output units    : KM-S')
  )
    throw new Error('Neptune vector frame/center/units mismatch');
  return text.split('$$SOE')[1]!.trim().split('\n')[0]!.split(',').slice(2, 8).map(Number);
}
export type NeptuneOrbit = SatelliteParameters['orbits'][number];
