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

export const SATURN_ROOT = 'data/raw-snapshots/e5c5-saturn-2026-11-13';
export const PRESERVED_SATURN_IDS = [
  'titan',
  'enceladus',
  'rhea',
  'dione',
  'iapetus',
  'mimas',
  'tethys',
  'hyperion',
] as const;
const names: Record<string, string> = {
  Phoebe: 'Феба',
  Janus: 'Янус',
  Epimetheus: 'Эпиметей',
  Helene: 'Елена',
  Telesto: 'Телесто',
  Calypso: 'Калипсо',
  Atlas: 'Атлас',
  Prometheus: 'Прометей',
  Pandora: 'Пандора',
  Pan: 'Пан',
  Ymir: 'Имир',
  Paaliaq: 'Палиак',
  Tarvos: 'Тарвос',
  Ijiraq: 'Иджирак',
  Suttungr: 'Суттунг',
  Kiviuq: 'Кивиук',
  Mundilfari: 'Мундильфари',
  Albiorix: 'Альбиорикс',
  Skathi: 'Скади',
  Erriapus: 'Эрриап',
  Siarnaq: 'Сиарнак',
  Thrymr: 'Трюм',
  Narvi: 'Нарви',
  Methone: 'Мефона',
  Pallene: 'Паллена',
  Polydeuces: 'Полидевк',
  Daphnis: 'Дафнис',
  Aegir: 'Эгир',
  Bebhionn: 'Бефинд',
  Bergelmir: 'Бергельмир',
  Bestla: 'Бестла',
  Farbauti: 'Фарбаути',
  Fenrir: 'Фенрир',
  Fornjot: 'Форньот',
  Hati: 'Хати',
  Hyrrokkin: 'Гирроккин',
  Kari: 'Кари',
  Loge: 'Логи',
  Skoll: 'Сколль',
  Surtur: 'Сурт',
  Tarqeq: 'Таркек',
  Greip: 'Грейп',
  Jarnsaxa: 'Ярнсакса',
  Anthe: 'Анфа',
  Aegaeon: 'Эгеон',
  Gridr: 'Грид',
  Angrboda: 'Ангрбода',
  Skrymir: 'Скрюмир',
  Gerd: 'Герд',
  Eggther: 'Эггтер',
  Beli: 'Бели',
  Gunnlod: 'Гуннлёд',
  Thiazzi: 'Тьяцци',
  Alvaldi: 'Альвальди',
  Geirrod: 'Гейррёд',
};
const poleUrl = 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc';

/** Frozen PCK secular BODY699 pole at the SAT480 TDB epoch. No spin angle or nutation guessed. */
export function saturnEpochPole(pck: string, jd: number) {
  const terms = (key: string) => {
    const match = new RegExp(
      `\\b${key}\\s*=\\s*\\(\\s*([+-]?[\\d.]+)\\s+([+-]?[\\d.]+)\\s+([+-]?[\\d.]+)`,
    ).exec(pck);
    if (!match) throw new Error(`Missing Saturn PCK polynomial ${key}`);
    return match.slice(1, 4).map(Number);
  };
  const t = (jd - 2451545) / 36525;
  const evaluate = (key: string) => {
    const [a, b, c] = terms(key) as [number, number, number];
    return a + b * t + c * t * t;
  };
  return { ra: evaluate('BODY699_POLE_RA'), dec: evaluate('BODY699_POLE_DEC') };
}

export function verifySaturnSources() {
  for (const [path, sha] of [
    [
      'data/raw-snapshots/e5c-parameters-2026-11-12/elements.html',
      '52c7f383c284bc9300fd151758d1df80c43993e3d1b1a1143554430c80032ed5',
    ],
    [
      'data/raw-snapshots/e5c-parameters-2026-11-12/physical.html',
      '9a9c004d950923ea368a8c4815d813c9c232c332d1586402a23b15d9581370d1',
    ],
  ] as const) {
    if (createHash('sha256').update(readFileSync(path)).digest('hex') !== sha)
      throw new Error(`Saturn frozen input integrity ${path}`);
  }
  const manifest = JSON.parse(readFileSync(`${SATURN_ROOT}/manifest.json`, 'utf8')) as {
    sources: Array<{ file: string; sha256: string; url: string }>;
  };
  const expected = ['609.txt', '610.txt', '619.txt', '620.txt', '65304.txt', 'pck00011.tpc'];
  if (manifest.sources.length !== expected.length) throw new Error('Saturn manifest scope');
  for (const file of expected) {
    const entry = manifest.sources.filter((s) => s.file === file);
    if (
      entry.length !== 1 ||
      !/^https:\/\/(?:ssd\.jpl|ssd-api\.jpl|naif\.jpl)\.nasa\.gov\//.test(entry[0]!.url) ||
      createHash('sha256')
        .update(readFileSync(`${SATURN_ROOT}/${file}`))
        .digest('hex') !== entry[0]!.sha256
    )
      throw new Error(`Saturn source integrity ${file}`);
  }
  const pck = readFileSync('data/raw-snapshots/e5-moons-2026-10-29/pck00011.tpc');
  if (
    createHash('sha256').update(pck).digest('hex') !==
    '3dff7b1dbeceaa01f25467767d3fa25816051c85d162d1edf04acb310ee28bb1'
  )
    throw new Error('Saturn PCK source integrity');
  return pck.toString('utf8');
}

export function buildSaturnMoons(): CelestialBody[] {
  const pck = verifySaturnSources();
  const cat = JSON.parse(
    readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8'),
  ) as SatelliteCatalogue;
  // Model activation links may change; frozen scientific identities must not.
  const identities = cat.satellites
    .filter((s) => s.parentId === 'saturn')
    .map((s) => ({
      id: s.id,
      parentId: s.parentId,
      iauNumber: s.iauNumber,
      iauName: s.iauName,
      designations: s.designations,
      confirmation: s.confirmation,
    }))
    .sort((a, b) => a.id.localeCompare(b.id, 'en'));
  if (
    createHash('sha256').update(JSON.stringify(identities)).digest('hex') !==
    '3bb4687c0feec2ceac700489d0a52a8fc1dd97e0c5da441744100707474e1cb7'
  )
    throw new Error('Saturn frozen identity integrity');
  const rows = cat.satellites.filter(
    (s) => s.parentId === 'saturn' && !(PRESERVED_SATURN_IDS as readonly string[]).includes(s.id),
  );
  if (rows.length !== 285 || rows.some((s) => !s.id.startsWith('saturn-')))
    throw new Error('Saturn identity scope');
  const params = loadSatelliteParameters();
  let laplaceCount = 0,
    eclipticCount = 0,
    equatorialCount = 0,
    absentCount = 0,
    radiusCount = 0;
  const bodies = rows.map((s) => {
    const row = params.records.find((r) => r.id === s.id);
    if (!row || row.orbits.length > 1) throw new Error(`Unreviewed Saturn alternatives ${s.id}`);
    const o = row.orbits[0];
    if (!o !== (s.id === 'saturn-s-2009-s1')) throw new Error('Saturn missing-orbit scope drift');
    let orbit: CelestialBody['orbit'] = null;
    const provenance: FieldProvenance[] = [];
    if (o) {
      const laplace = o.frame === 'Laplace',
        equatorial = o.frame === 'equatorial';
      if (laplace) {
        laplaceCount++;
        const phoebe = o.code === '609';
        if (
          !['SAT441', 'SAT415'].includes(o.model) ||
          o.epochTdb !== '2000-01-01.5' ||
          o.poleRaDeg !== (phoebe ? 276 : 40.6) ||
          o.poleDecDeg !== (phoebe ? 67.5 : 83.5)
        )
          throw new Error(`Saturn published Laplace frame drift ${s.id}`);
      } else if (equatorial) {
        equatorialCount++;
        if (o.code !== '65304' || o.model !== 'SAT480' || o.epochTdb !== '2009-02-26.03')
          throw new Error('Saturn equatorial frame drift');
      } else {
        eclipticCount++;
        if (
          o.frame !== 'ecliptic' ||
          !['SAT456', 'SAT457', 'SAT455', 'SAT459'].includes(o.model) ||
          o.epochTdb !== '2000-01-01.5'
        )
          throw new Error(`Saturn ecliptic frame drift ${s.id}`);
      }
      const jd = tdbCalendarJd(o.epochTdb),
        pole = equatorial ? saturnEpochPole(pck, jd) : null;
      orbit = {
        semiMajorAxisKm: o.aKm,
        eccentricity: o.e,
        inclinationDeg: o.inclinationDeg,
        orbitalPeriodDays: o.periodDays,
        longitudeOfAscendingNodeDeg: o.nodeDeg,
        argumentOfPeriapsisDeg: o.periapsisDeg,
        // JSON has no distinct negative zero; retain signed nonzero anomalies.
        meanAnomalyAtEpochDeg: Object.is(o.meanAnomalyDeg, -0) ? 0 : o.meanAnomalyDeg,
        epoch: o.epochTdb,
        epochJdTdb: jd,
        referenceFrame: laplace
          ? 'JPL local Laplace plane; node on ICRF equator'
          : equatorial
            ? 'Saturn equatorial plane; frozen PCK00011 pole at element epoch; node on ICRF equator'
            : 'mean ecliptic and equinox of J2000',
        ...(laplace
          ? { framePoleRaDeg: o.poleRaDeg!, framePoleDecDeg: o.poleDecDeg! }
          : pole
            ? { framePoleRaDeg: pole.ra, framePoleDecDeg: pole.dec }
            : {}),
      };
      for (const field of Object.keys(orbit))
        provenance.push({
          field: `orbit.${field}`,
          source:
            equatorial && field.startsWith('framePole')
              ? 'NAIF PCK00011 BODY699 pole'
              : `JPL mean elements ${o.model}`,
          sourceUrl: equatorial && field.startsWith('framePole') ? poleUrl : PARAMETER_URLS.elements,
          retrievedAt: equatorial && field.startsWith('framePole') ? '2026-10-29' : '2026-11-12',
          note: `Code ${o.code}; Gregorian TDB calendar to JD. ${equatorial ? 'PCK secular pole evaluated at JD2454888.53, then held fixed; approximate adapter, not a published SAT480 pole.' : laplace ? 'Published oriented Laplace pole used directly, without IAU substitution.' : 'J2000 ecliptic rows not rotated; positive period and source inclination preserve retrograde direction.'} Rounded mean educational orbit, NOT a precise/current ephemeris. No precession, resonance or coorbital exchange simulation; e=0 is table precision, not proof of an exact circle.`,
        });
    } else absentCount++;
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
        if (field === 'radiusKm') radiusCount++;
        provenance.push({
          field: `physical.${field}`,
          source: 'JPL satellite physical parameters',
          sourceUrl: PARAMETER_URLS.physical,
          retrievedAt: '2026-11-12',
          ...(m.sigma !== null ? { uncertainty: m.sigma } : {}),
          note:
            field === 'radiusKm'
              ? 'Volume-equivalent mean radius; not measured spherical shape.'
              : 'Published derived density; not independent measurement.',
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
      parentId: 'saturn',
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
        `TODO(data): ${unknown} — no accepted measurement; no inferred mass, rotation or shape`,
        'TODO(data): environment.meanTemperatureK, minTemperatureK, maxTemperatureK, atmosphere, hasRings — not established by selected sources',
        'TODO(data): highlights — editorial citations pending',
        ...(!o
          ? [
              'TODO(data): orbit — no accepted numerical orbit for S/2009 S1; static schematic placement only, no orbital path or physical location inferred from identity',
            ]
          : []),
      ],
    });
  });
  if (
    laplaceCount !== 16 ||
    eclipticCount !== 267 ||
    equatorialCount !== 1 ||
    absentCount !== 1 ||
    radiusCount !== 8
  )
    throw new Error('Saturn accepted frames/physical scope drift');
  return bodies;
}
