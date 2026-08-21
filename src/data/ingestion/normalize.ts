/**
 * Turns a raw JPL/NASA snapshot into normalised body files.
 *
 *   data/raw-snapshots/*.raw.json  ->  normalize  ->  src/data/bodies/*.json
 *
 * Every value it writes carries a provenance entry naming the page it came
 * from and the date it was retrieved. Values that no consulted source stated
 * are written as null and listed in `todo`, so a gap in the data is visible
 * rather than quietly filled in.
 *
 * Run with: pnpm tsx src/data/ingestion/normalize.ts
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CelestialBody, FieldProvenance } from '../schema/celestialBody';

const SNAPSHOT = 'data/raw-snapshots/jpl-2026-08-20.raw.json';
const OUTPUT_DIR = 'src/data/bodies';

/** CODATA 2018, the same constant JPL used for the mass values on its pages. */
const G_KM3_PER_KG_S2 = 6.6743e-20;

const RETRIEVED_AT = '2026-08-20';

interface RawSnapshot {
  sources: Record<string, { name: string; url: string; note?: string }>;
  planetPhysical: Record<string, Record<string, number>>;
  planetElements: Record<string, Record<string, number>>;
  satellitePhysical: Record<string, Record<string, number>>;
  satelliteElements: Record<string, { aKm: number; e: number; iDeg: number; periodDays: number; referencePlane: string }>;
  satelliteCounts: Record<string, number>;
  sun: Record<string, unknown>;
}

const raw = JSON.parse(readFileSync(SNAPSHOT, 'utf8')) as RawSnapshot;

const src = (key: string) => {
  const entry = raw.sources[key];
  if (!entry) throw new Error(`snapshot has no source entry "${key}"`);
  return entry;
};

const provenance = (
  field: string,
  sourceKey: string,
  // Explicit `undefined` is allowed here so call sites can pass a conditional
  // note without building a spread; the returned object still omits the key.
  extra: { note?: string | undefined; uncertainty?: number | undefined } = {},
): FieldProvenance => {
  const source = src(sourceKey);
  return {
    field,
    source: source.name,
    sourceUrl: source.url,
    retrievedAt: RETRIEVED_AT,
    ...(extra.note !== undefined ? { note: extra.note } : {}),
    ...(extra.uncertainty !== undefined ? { uncertainty: extra.uncertainty } : {}),
  };
};

const AU_KM = 149597870.7; // IAU 2012 definition, exact.
const DAYS_TO_HOURS = 24;

/** Fields no consulted source provided. Listed per body so the gaps stay visible. */
const COMMON_TODO = [
  'TODO(data): environment.meanTemperatureK — no source consulted published it',
  'TODO(data): environment.atmosphere — needs a citable source',
  'TODO(data): physical.axialTiltDeg — needs a citable source',
  'TODO(data): highlights — editorial text, needs review before release',
];

// --- names ------------------------------------------------------------------

const NAMES: Record<string, { ru: string; en: string }> = {
  sun: { ru: 'Солнце', en: 'Sun' },
  mercury: { ru: 'Меркурий', en: 'Mercury' },
  venus: { ru: 'Венера', en: 'Venus' },
  earth: { ru: 'Земля', en: 'Earth' },
  mars: { ru: 'Марс', en: 'Mars' },
  jupiter: { ru: 'Юпитер', en: 'Jupiter' },
  saturn: { ru: 'Сатурн', en: 'Saturn' },
  uranus: { ru: 'Уран', en: 'Uranus' },
  neptune: { ru: 'Нептун', en: 'Neptune' },
  moon: { ru: 'Луна', en: 'Moon' },
  phobos: { ru: 'Фобос', en: 'Phobos' },
  deimos: { ru: 'Деймос', en: 'Deimos' },
  io: { ru: 'Ио', en: 'Io' },
  europa: { ru: 'Европа', en: 'Europa' },
  ganymede: { ru: 'Ганимед', en: 'Ganymede' },
  callisto: { ru: 'Каллисто', en: 'Callisto' },
  titan: { ru: 'Титан', en: 'Titan' },
  enceladus: { ru: 'Энцелад', en: 'Enceladus' },
  rhea: { ru: 'Рея', en: 'Rhea' },
  dione: { ru: 'Диона', en: 'Dione' },
  iapetus: { ru: 'Япет', en: 'Iapetus' },
  miranda: { ru: 'Миранда', en: 'Miranda' },
  ariel: { ru: 'Ариэль', en: 'Ariel' },
  titania: { ru: 'Титания', en: 'Titania' },
  oberon: { ru: 'Оберон', en: 'Oberon' },
  triton: { ru: 'Тритон', en: 'Triton' },
};

const FEATURED_MOONS: Record<string, string[]> = {
  earth: ['moon'],
  mars: ['phobos', 'deimos'],
  jupiter: ['io', 'europa', 'ganymede', 'callisto'],
  saturn: ['titan', 'enceladus', 'rhea', 'dione', 'iapetus'],
  uranus: ['miranda', 'ariel', 'titania', 'oberon'],
  neptune: ['triton'],
};

const PLANET_ORDER = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const;

const nameOf = (id: string) => {
  const entry = NAMES[id];
  if (!entry) throw new Error(`no name registered for "${id}"`);
  return entry;
};

// --- the Sun ----------------------------------------------------------------

function buildSun(): CelestialBody {
  const sun = raw.sun;
  const radiusKm = sun['radiusKmApprox'] as number;
  const rotationDays = sun['equatorialRotationPeriodDaysApprox'] as number;
  const photosphereC = sun['photosphereTemperatureCApprox'] as number;
  const roundedNote = 'NASA Science publishes this as an approximate, rounded figure; recorded as printed.';

  return {
    id: 'sun',
    kind: 'star',
    parentId: null,
    names: nameOf('sun'),
    physical: {
      radiusKm,
      equatorialRadiusKm: null,
      polarRadiusKm: null,
      // The page gives mass only as "more than 330,000 Earths". A comparison is
      // not a measurement, so deriving a number from it would be inventing one.
      massKg: null,
      densityGCm3: null,
      surfaceGravityMs2: null,
      rotationPeriodHours: rotationDays * DAYS_TO_HOURS,
      axialTiltDeg: null,
    },
    orbit: null,
    environment: {
      meanTemperatureK: photosphereC + 273.15,
      minTemperatureK: null,
      maxTemperatureK: null,
      atmosphere: null,
      hasRings: false,
    },
    satellites: null,
    highlights: [],
    presentation: { defaultTextureSet: 'sun', accentColor: '#ff7a18' },
    provenance: [
      provenance('physical.radiusKm', 'sun', { note: roundedNote }),
      provenance('physical.rotationPeriodHours', 'sun', {
        note: `Derived from the stated equatorial rotation of about ${rotationDays} Earth days. ${roundedNote}`,
      }),
      provenance('environment.meanTemperatureK', 'sun', {
        note: `Derived from the stated photosphere temperature of about ${photosphereC} °C. ${roundedNote}`,
      }),
      provenance('environment.hasRings', 'sun', { note: 'A star has no ring system.' }),
    ],
    todo: [
      'TODO(data): physical.massKg — NASA Science states mass only as a comparison to Earth, not as a figure',
      'TODO(data): physical.densityGCm3, surfaceGravityMs2 — not stated on the page consulted',
      'TODO(data): highlights — editorial text, needs review before release',
    ],
  };
}

// --- planets ----------------------------------------------------------------

function buildPlanet(id: (typeof PLANET_ORDER)[number]): CelestialBody {
  const phys = raw.planetPhysical[id];
  const elem = raw.planetElements[id];
  if (!phys || !elem) throw new Error(`snapshot is missing data for planet "${id}"`);

  const massKg = (phys['massE24Kg'] as number) * 1e24;
  const rotationDays = phys['siderealRotationPeriodDays'] as number;
  const semiMajorAxisKm = (elem['aAu'] as number) * AU_KM;

  // Mean anomaly at epoch = mean longitude - longitude of perihelion.
  const meanAnomalyDeg = (((elem['lDeg'] as number) - (elem['longPeriDeg'] as number)) % 360 + 360) % 360;
  // Argument of periapsis = longitude of perihelion - longitude of ascending node.
  const argPeriDeg = (((elem['longPeriDeg'] as number) - (elem['longNodeDeg'] as number)) % 360 + 360) % 360;
  // The mean longitude rate is published in degrees per Julian century, which
  // is the orbital period stated a different way: one revolution is 360°.
  const JULIAN_CENTURY_DAYS = 36525;
  const orbitalPeriodDays = (360 * JULIAN_CENTURY_DAYS) / (elem['lRate'] as number);

  // The published inclination for Earth is a tiny negative number; the schema
  // stores inclination in [0, 180], so take the magnitude and say so.
  const inclinationDeg = Math.abs(elem['iDeg'] as number);

  const featured = FEATURED_MOONS[id] ?? [];
  const knownCount = raw.satelliteCounts[id];

  const earthNote =
    id === 'earth'
      ? ' Published for the Earth-Moon barycentre rather than for Earth itself.'
      : '';

  return {
    id,
    kind: 'planet',
    parentId: 'sun',
    names: nameOf(id),
    physical: {
      radiusKm: phys['meanRadiusKm'] as number,
      equatorialRadiusKm: phys['equatorialRadiusKm'] as number,
      polarRadiusKm: null,
      massKg,
      densityGCm3: phys['bulkDensityGCm3'] as number,
      surfaceGravityMs2: phys['equatorialGravityMs2'] as number,
      rotationPeriodHours: rotationDays * DAYS_TO_HOURS,
      axialTiltDeg: null,
    },
    orbit: {
      semiMajorAxisKm,
      eccentricity: elem['e'] as number,
      inclinationDeg,
      orbitalPeriodDays,
      longitudeOfAscendingNodeDeg: elem['longNodeDeg'] as number,
      argumentOfPeriapsisDeg: argPeriDeg,
      meanAnomalyAtEpochDeg: meanAnomalyDeg,
      epoch: 'J2000',
      referenceFrame: 'mean ecliptic and equinox of J2000',
    },
    environment: {
      meanTemperatureK: null,
      minTemperatureK: null,
      maxTemperatureK: null,
      atmosphere: null,
      hasRings: null,
    },
    satellites: {
      knownCount: knownCount ?? null,
      knownCountAsOf: knownCount === undefined ? null : RETRIEVED_AT,
      featured,
    },
    highlights: [],
    presentation: { defaultTextureSet: id },
    provenance: [
      provenance('physical.radiusKm', 'planetPhysical', {
        uncertainty: phys['meanRadiusUncertaintyKm'] as number,
      }),
      provenance('physical.equatorialRadiusKm', 'planetPhysical', {
        uncertainty: phys['equatorialRadiusUncertaintyKm'] as number,
      }),
      provenance('physical.massKg', 'planetPhysical', {
        note: 'Published as ×10^24 kg; converted to kg without rounding.',
        uncertainty: (phys['massUncertaintyE24Kg'] as number) * 1e24,
      }),
      provenance('physical.densityGCm3', 'planetPhysical', {
        uncertainty: phys['densityUncertaintyGCm3'] as number,
      }),
      provenance('physical.surfaceGravityMs2', 'planetPhysical', {
        note: 'Published as equatorial gravity.',
      }),
      provenance('physical.rotationPeriodHours', 'planetPhysical', {
        note: `Derived from the published sidereal rotation period of ${rotationDays} days. A negative value means retrograde rotation.`,
      }),
      provenance('orbit.semiMajorAxisKm', 'planetElements', {
        note: `Published as ${elem['aAu']} au; converted using 1 au = ${AU_KM} km (IAU 2012).${earthNote}`,
      }),
      provenance('orbit.eccentricity', 'planetElements', { note: earthNote.trim() || undefined }),
      provenance('orbit.inclinationDeg', 'planetElements', {
        note:
          `Published as ${elem['iDeg']}° with respect to the mean ecliptic of J2000.` +
          ((elem['iDeg'] as number) < 0 ? ' Stored as magnitude, since inclination is defined on [0, 180].' : '') +
          earthNote,
      }),
      provenance('orbit.longitudeOfAscendingNodeDeg', 'planetElements', { note: earthNote.trim() || undefined }),
      provenance('orbit.argumentOfPeriapsisDeg', 'planetElements', {
        note: `Derived: longitude of perihelion (${elem['longPeriDeg']}°) minus longitude of ascending node (${elem['longNodeDeg']}°), normalised to [0, 360).${earthNote}`,
      }),
      provenance('orbit.meanAnomalyAtEpochDeg', 'planetElements', {
        note: `Derived: mean longitude (${elem['lDeg']}°) minus longitude of perihelion (${elem['longPeriDeg']}°), normalised to [0, 360).${earthNote}`,
      }),
      provenance('orbit.orbitalPeriodDays', 'planetElements', {
        note: `Derived from the published mean longitude rate of ${elem['lRate']}°/century: one revolution is 360°, so the period is 360 × 36525 ÷ rate days.${earthNote}`,
      }),
      provenance('orbit.epoch', 'planetElements'),
      provenance('orbit.referenceFrame', 'planetElements'),
      ...(knownCount === undefined
        ? []
        : [
            provenance('satellites.knownCount', 'satelliteAbsence', {
              note: 'The page states that no planetary satellites are known around Mercury or Venus.',
            }),
          ]),
    ],
    todo: [
      ...COMMON_TODO,
      'TODO(data): environment.hasRings — needs a citable source, not assumed',
      ...(knownCount === undefined
        ? ['TODO(data): satellites.knownCount — no per-planet confirmed count was published on the pages consulted']
        : []),
    ],
  };
}

// --- moons ------------------------------------------------------------------

function buildMoon(id: string, parentId: string): CelestialBody {
  const phys = raw.satellitePhysical[id];
  const elem = raw.satelliteElements[id];
  if (!phys || !elem) throw new Error(`snapshot is missing data for satellite "${id}"`);

  const gm = phys['gm'] as number;
  const massKg = gm / G_KM3_PER_KG_S2;

  return {
    id,
    kind: 'moon',
    parentId,
    names: nameOf(id),
    physical: {
      radiusKm: phys['meanRadiusKm'] as number,
      equatorialRadiusKm: null,
      polarRadiusKm: null,
      massKg,
      densityGCm3: phys['densityGCm3'] as number,
      surfaceGravityMs2: null,
      rotationPeriodHours: null,
      axialTiltDeg: null,
    },
    orbit: {
      semiMajorAxisKm: elem.aKm,
      // Several satellites are published with e = 0.000, which the schema
      // accepts; it means "below the published precision", not "exactly zero".
      eccentricity: elem.e,
      inclinationDeg: elem.iDeg,
      orbitalPeriodDays: elem.periodDays,
      longitudeOfAscendingNodeDeg: null,
      argumentOfPeriapsisDeg: null,
      meanAnomalyAtEpochDeg: null,
      epoch: '2000-01-01.5',
      referenceFrame: `${elem.referencePlane} plane`,
    },
    environment: {
      meanTemperatureK: null,
      minTemperatureK: null,
      maxTemperatureK: null,
      atmosphere: null,
      hasRings: false,
    },
    satellites: null,
    highlights: [],
    presentation: { defaultTextureSet: id },
    provenance: [
      provenance('physical.radiusKm', 'satellitePhysical', {
        uncertainty: phys['radiusUncertaintyKm'] as number,
      }),
      provenance('physical.massKg', 'satellitePhysical', {
        note: `Derived from the published GM of ${gm} km^3/s^2 using the CODATA 2018 gravitational constant G = ${G_KM3_PER_KG_S2} km^3 kg^-1 s^-2.`,
      }),
      provenance('physical.densityGCm3', 'satellitePhysical', {
        uncertainty: phys['densityUncertaintyGCm3'] as number,
      }),
      provenance('orbit.semiMajorAxisKm', 'satelliteElements'),
      provenance('orbit.eccentricity', 'satelliteElements', {
        note: elem.e === 0 ? 'Published as 0.000: below the precision of the published table, not exactly circular.' : undefined,
      }),
      provenance('orbit.inclinationDeg', 'satelliteElements', {
        note: `Measured with respect to the ${elem.referencePlane} plane.${elem.iDeg > 90 ? ' An inclination above 90° means a retrograde orbit.' : ''}`,
      }),
      provenance('orbit.orbitalPeriodDays', 'satelliteElements'),
      provenance('orbit.epoch', 'satelliteElements'),
      provenance('orbit.referenceFrame', 'satelliteElements'),
      provenance('environment.hasRings', 'satellitePhysical', {
        note: 'No ring system is attributed to this satellite by the sources consulted.',
      }),
    ],
    todo: [
      ...COMMON_TODO,
      'TODO(data): physical.surfaceGravityMs2 — derivable from GM and radius, but should be checked against a published figure first',
      'TODO(data): physical.rotationPeriodHours — most of these are tidally locked, but that needs a citable source',
      'TODO(data): orbit.longitudeOfAscendingNodeDeg, argumentOfPeriapsisDeg, meanAnomalyAtEpochDeg — the mean-elements table publishes only a, e, i and P',
    ],
  };
}

// --- run --------------------------------------------------------------------

const catalogue: CelestialBody[] = [buildSun()];

for (const planet of PLANET_ORDER) {
  catalogue.push(buildPlanet(planet));
}

for (const [planet, moons] of Object.entries(FEATURED_MOONS)) {
  for (const moon of moons) {
    catalogue.push(buildMoon(moon, planet));
  }
}

for (const body of catalogue) {
  writeFileSync(join(OUTPUT_DIR, `${body.id}.json`), `${JSON.stringify(body, null, 2)}\n`, 'utf8');
}

const withGaps = catalogue.filter((body) => body.todo.length > 0).length;
console.log(`normalize: wrote ${catalogue.length} body file(s) to ${OUTPUT_DIR}`);
console.log(`           ${withGaps} of them have documented data gaps (see the "todo" field)`);
