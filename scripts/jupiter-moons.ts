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

export const JUPITER_ROOT = 'data/raw-snapshots/e5c4-jupiter-2026-11-13';
const names: Record<string, string> = {
  Amalthea: 'Амальтея',
  Himalia: 'Гималия',
  Elara: 'Элара',
  Pasiphae: 'Пасифе',
  Sinope: 'Синопе',
  Lysithea: 'Лиситея',
  Carme: 'Карме',
  Ananke: 'Ананке',
  Leda: 'Леда',
  Thebe: 'Фива',
  Adrastea: 'Адрастея',
  Metis: 'Метида',
  Callirrhoe: 'Каллирое',
  Themisto: 'Фемисто',
  Megaclite: 'Мегаклите',
  Taygete: 'Тайгете',
  Chaldene: 'Халдене',
  Harpalyke: 'Гарпалике',
  Kalyke: 'Калике',
  Iocaste: 'Иокасте',
  Erinome: 'Эриноме',
  Isonoe: 'Исоное',
  Praxidike: 'Праксидике',
  Autonoe: 'Автоное',
  Thyone: 'Тионе',
  Hermippe: 'Гермиппе',
  Aitne: 'Этне',
  Eurydome: 'Эвридоме',
  Euanthe: 'Эванте',
  Euporie: 'Эвпорие',
  Orthosie: 'Ортозие',
  Sponde: 'Спонде',
  Kale: 'Кале',
  Pasithee: 'Паситее',
  Hegemone: 'Гегемоне',
  Mneme: 'Мнеме',
  Aoede: 'Аоэде',
  Thelxinoe: 'Телксиное',
  Arche: 'Архе',
  Kallichore: 'Каллихоре',
  Helike: 'Гелике',
  Carpo: 'Карпо',
  Eukelade: 'Эвкеладе',
  Cyllene: 'Киллене',
  Kore: 'Коре',
  Herse: 'Герсе',
  Dia: 'Дия',
  Eirene: 'Эйрене',
  Philophrosyne: 'Филофросине',
  Eupheme: 'Эвфеме',
  Valetudo: 'Валетудо',
  Pandia: 'Пандия',
  Ersa: 'Эрса',
};

export function buildJupiterMoons(): CelestialBody[] {
  const manifest = JSON.parse(readFileSync(`${JUPITER_ROOT}/manifest.json`, 'utf8')) as {
    sources: Array<{ file: string; sha256: string }>;
  };
  const expected = ['505.txt', '506.txt', '508.txt'];
  if (manifest.sources.length !== expected.length) throw Error('Jupiter manifest scope');
  for (const file of expected) {
    const rows = manifest.sources.filter((s) => s.file === file);
    if (
      rows.length !== 1 ||
      createHash('sha256')
        .update(readFileSync(`${JUPITER_ROOT}/${file}`))
        .digest('hex') !== rows[0]!.sha256
    )
      throw Error(`Jupiter source integrity ${file}`);
  }
  const cat = JSON.parse(
    readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8'),
  ) as SatelliteCatalogue;
  const rows = cat.satellites.filter(
    (s) => s.parentId === 'jupiter' && !['io', 'europa', 'ganymede', 'callisto'].includes(s.id),
  );
  if (rows.length !== 111) throw Error('Jupiter identity scope');
  const params = loadSatelliteParameters();
  return rows.map((s) => {
    const row = params.records.find((r) => r.id === s.id)!;
    if (row.orbits.length !== 1) throw Error(`Unreviewed Jupiter alternatives ${s.id}`);
    const o = row.orbits[0]!,
      inner = o.model === 'JUP365';
    if (
      o.epochTdb !== '2000-01-01.5' ||
      (inner
        ? o.frame !== 'Laplace' || o.poleRaDeg !== 268.1 || o.poleDecDeg !== 64.5
        : o.frame !== 'ecliptic' || !['JUP347', 'JUP348', 'JUP349'].includes(o.model))
    )
      throw Error('Jupiter frame/model/epoch drift');
    const orbit = {
      semiMajorAxisKm: o.aKm,
      eccentricity: o.e,
      inclinationDeg: o.inclinationDeg,
      orbitalPeriodDays: o.periodDays,
      longitudeOfAscendingNodeDeg: o.nodeDeg,
      argumentOfPeriapsisDeg: o.periapsisDeg,
      meanAnomalyAtEpochDeg: o.meanAnomalyDeg,
      epoch: o.epochTdb,
      epochJdTdb: tdbCalendarJd(o.epochTdb),
      referenceFrame: inner
        ? 'JPL local Laplace plane; node on ICRF equator'
        : 'mean ecliptic and equinox of J2000',
      ...(inner ? { framePoleRaDeg: o.poleRaDeg!, framePoleDecDeg: o.poleDecDeg! } : {}),
    };
    const provenance: FieldProvenance[] = Object.keys(orbit).map((field) => ({
      field: `orbit.${field}`,
      source: `JPL mean elements ${o.model}`,
      sourceUrl: PARAMETER_URLS.elements,
      retrievedAt: '2026-11-12',
      note: `Code ${o.code}. Published oriented Laplace pole, no IAU substitution/antipode; ecliptic rows not rotated. Gregorian TDB calendar to JD. Rounded mean educational orbit, NOT a precise/current ephemeris; published e=0 is table precision, not proof of an exact circle.`,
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
    for (const field of ['radiusKm', 'densityGCm3'] as const) {
      const m = row.physical?.[field];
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
              ? 'Volume-equivalent mean radius, not spherical shape evidence.'
              : 'Published derived density; not an independent measurement.',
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
      parentId: 'jupiter',
      names: {
        ru: names[s.iauName ?? ''] ?? s.iauName ?? s.designations[0]!,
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
        `TODO(data): ${unknown} — no accepted measurement; GM limits not converted to mass, no assumed spin or shape`,
        'TODO(data): environment.meanTemperatureK, minTemperatureK, maxTemperatureK, atmosphere, hasRings — not established by selected sources',
        'TODO(data): highlights — editorial citations pending',
      ],
    });
  });
}
