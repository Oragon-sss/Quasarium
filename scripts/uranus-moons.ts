import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  celestialBodySchema,
  type CelestialBody,
  type FieldProvenance,
} from '../src/data/schema/celestialBody';
import { loadSatelliteParameters, PARAMETER_URLS } from './satellite-parameters';
import { tdbCalendarJd } from './neptune-moons';
import type { SatelliteCatalogue } from '../src/data/schema/satelliteCatalogue';
export const URANUS_ROOT = 'data/raw-snapshots/e5c3-uranus-2026-11-13';
const pckUrl = 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc';
const names: Record<string, string> = {
  Cordelia: 'Корделия',
  Ophelia: 'Офелия',
  Bianca: 'Бианка',
  Cressida: 'Крессида',
  Desdemona: 'Дездемона',
  Juliet: 'Джульетта',
  Portia: 'Порция',
  Rosalind: 'Розалинда',
  Belinda: 'Белинда',
  Puck: 'Пак',
  Caliban: 'Калибан',
  Sycorax: 'Сикоракса',
  Prospero: 'Просперо',
  Setebos: 'Сетебос',
  Stephano: 'Стефано',
  Trinculo: 'Тринкуло',
  Francisco: 'Франциско',
  Margaret: 'Маргарита',
  Ferdinand: 'Фердинанд',
  Perdita: 'Пердита',
  Mab: 'Маб',
  Cupid: 'Купидон',
};
export function buildUranusMoons(): CelestialBody[] {
  const manifest = JSON.parse(readFileSync(`${URANUS_ROOT}/manifest.json`, 'utf8')) as {
    sources: Array<{ file: string; sha256: string }>;
  };
  const expected = [
    'pck00011.tpc',
    '706-j2000.txt',
    '715-j2000.txt',
    '715-2025.txt',
    '716-2020.txt',
    '723-2020.txt',
    '75051-2020.txt',
    '706-2025.txt',
  ];
  if (manifest.sources.length !== expected.length) throw Error('Uranus manifest scope');
  for (const file of expected) {
    const s = manifest.sources.filter((s) => s.file === file);
    if (
      s.length !== 1 ||
      createHash('sha256')
        .update(readFileSync(`${URANUS_ROOT}/${file}`))
        .digest('hex') !== s[0]!.sha256
    )
      throw Error(`Uranus source integrity ${file}`);
  }
  const pck = readFileSync(`${URANUS_ROOT}/pck00011.tpc`, 'utf8');
  const cat = JSON.parse(
    readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8'),
  ) as SatelliteCatalogue;
  const rows = cat.satellites.filter(
    (s) => s.parentId === 'uranus' && !['ariel', 'umbriel', 'miranda', 'titania', 'oberon'].includes(s.id),
  );
  if (rows.length !== 24) throw Error('Uranus identity scope');
  const params = loadSatelliteParameters();
  return rows.map((s) => {
    const solutions = params.records.find((r) => r.id === s.id)!.orbits;
    const chosen = solutions.filter((o) => o.model === 'URA184' || o.model === 'URA117');
    if (chosen.length !== 1) throw Error(`Unreviewed Uranus solution ${s.id}`);
    const o = chosen[0]!,
      inner = o.model === 'URA184';
    if (
      inner
        ? o.frame !== 'Laplace' ||
          o.epochTdb !== '2025-01-01.0' ||
          o.poleRaDeg !== 77.3 ||
          o.poleDecDeg !== 15.2
        : o.frame !== 'ecliptic' || o.epochTdb !== '2020-01-01.0'
    )
      throw Error('Uranus frame/epoch drift');
    const orbit = {
      semiMajorAxisKm: o.aKm,
      eccentricity: o.e,
      inclinationDeg: o.inclinationDeg,
      orbitalPeriodDays: o.periodDays,
      longitudeOfAscendingNodeDeg: o.nodeDeg,
      argumentOfPeriapsisDeg: o.periapsisDeg,
      meanAnomalyAtEpochDeg: o.meanAnomalyDeg,
      epoch: o.epochTdb,
      referenceFrame: inner
        ? 'JPL local Laplace plane; node on ICRF equator'
        : 'mean ecliptic and equinox of J2000',
      epochJdTdb: tdbCalendarJd(o.epochTdb),
      ...(inner ? { framePoleRaDeg: o.poleRaDeg!, framePoleDecDeg: o.poleDecDeg! } : {}),
    };
    const provenance: FieldProvenance[] = Object.keys(orbit).map((field) => ({
      field: `orbit.${field}`,
      source: `JPL mean elements ${o.model}`,
      sourceUrl: PARAMETER_URLS.elements,
      retrievedAt: '2026-11-12',
      note: `Code ${o.code}. Published oriented Laplace pole used without a second antipode; ecliptic rows are not rotated. Mean educational orbit, NOT a precise/current ephemeris. Gregorian TDB calendar arithmetic for JD. Puck explicitly selects URA184; URA182 alternative retained in numerical catalogue.`,
    }));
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
    const code = Number(o.code);
    if (code >= 706 && code <= 715) {
      const m = new RegExp(`BODY${code}_RADII\\s*=\\s*\\(\\s*([\\d.]+)\\s+([\\d.]+)\\s+([\\d.]+)`).exec(pck);
      if (!m || m[1] !== m[2] || m[2] !== m[3]) throw Error('PCK historical mean radius drift');
      physical.radiusKm = Number(m[1]);
      provenance.push({
        field: 'physical.radiusKm',
        source: 'NAIF PCK00011, historical IAU2015 mean radius',
        sourceUrl: pckUrl,
        retrievedAt: '2026-10-29',
        note: 'Historical mean radius from IAU2015 PCK section706–715. Spherical kernel encoding is not a measured triaxial shape; no sigma assumed, not a current high-precision measurement.',
      });
    }
    const unknown = Object.entries(physical)
      .filter(([, v]) => v === null)
      .map(([k]) => `physical.${k}`)
      .join(', ');
    return celestialBodySchema.parse({
      id: s.id,
      kind: 'moon',
      parentId: 'uranus',
      names: {
        ru: names[s.iauName ?? ''] ?? s.designations[0]!,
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
        `TODO(data): ${unknown} — no accepted measurement, uncertainty, spin or shape inferred`,
        'TODO(data): environment.meanTemperatureK, minTemperatureK, maxTemperatureK, atmosphere, hasRings — not established by selected sources',
        'TODO(data): highlights — editorial citations pending',
      ],
    });
  });
}
