import { createHash } from 'node:crypto';
import {
  celestialBodySchema,
  type CelestialBody,
  type FieldProvenance,
} from '../src/data/schema/celestialBody';
import { satelliteCatalogueSchema } from '../src/data/schema/satelliteCatalogue';

export const DWARF_IDS = ['ceres', 'pluto', 'eris', 'haumea', 'makemake'] as const;
const names: Record<string, string> = {
  ceres: 'Церера',
  pluto: 'Плутон',
  eris: 'Эрида',
  haumea: 'Хаумеа',
  makemake: 'Макемаке',
  Charon: 'Харон',
  Styx: 'Стикс',
  Nix: 'Никта',
  Hydra: 'Гидра',
  Kerberos: 'Кербер',
  Dysnomia: 'Дисномия',
  "Hi'iaka": 'Хииака',
  Namaka: 'Намака',
};
const designations = { ceres: '1', pluto: '134340', eris: '136199', haumea: '136108', makemake: '136472' };
export const DWARF_SOURCE_ROOT = 'data/raw-snapshots/dwarfs-2026-10-28';
const sourceTitle = (id: string): string =>
  id === 'jpl-dwarf-physical'
    ? 'NASA/JPL — физические характеристики карликовых планет'
    : id === 'jpl-moon-physical'
      ? 'NASA/JPL — физические характеристики спутников'
      : id === 'jpl-moon-elements'
        ? 'NASA/JPL — средние орбитальные элементы PLU060'
        : id === 'pluto-pole'
          ? 'NASA/JPL NAIF — полюс Плутона, PCK00011'
          : id.startsWith('sbdb-')
            ? 'NASA/JPL SBDB — орбита и подтверждённые спутники'
            : id === 'nasa-makemake'
              ? 'NASA — факты о Макемаке'
              : 'NASA — факты о Церере';
export interface DwarfManifest {
  retrievedAt: string;
  sources: Array<{ id: string; file: string; url: string; sha256: string }>;
}
interface Value {
  name: string;
  value: string;
  units: string | null;
  sigma: string | null;
  ref?: string;
  notes?: string;
}
interface SBDB {
  signature: { version: string };
  object: { des: string; fullname: string; orbit_class: { code: string } };
  orbit: { epoch: string; equinox: string; elements: Value[] };
  sat: Array<{ iau_name: string; confirmed: string; prov_des: string; orbit: Record<string, unknown> }>;
}
function text(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&plusmn;|&pm;/g, '±')
    .replace(/\s+/g, ' ')
    .trim();
}
/** HTML permits omitted closing td tags; split on openers rather than dropping columns. */
export function sourceRows(html: string): string[][] {
  return [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((row) =>
    row[1]!
      .split(/<td\b[^>]*>/g)
      .slice(1)
      .map(text),
  );
}
const number = (cell: string): number => {
  const n = Number.parseFloat(cell);
  if (!Number.isFinite(n)) throw new Error(`Invalid numeric cell ${cell}`);
  return n;
};
export function verifyDwarfSources(
  manifest: DwarfManifest,
  bytes: Record<string, Buffer>,
): Record<string, string> {
  if (manifest.retrievedAt !== '2026-10-28') throw new Error('Unexpected dwarf snapshot date');
  const ids = new Set<string>(),
    paths = new Set<string>();
  for (const source of manifest.sources) {
    if (
      ids.has(source.id) ||
      paths.has(source.file) ||
      !/^https:\/\/(?:ssd\.jpl|ssd-api\.jpl|naif\.jpl|science)\.nasa\.gov\//.test(source.url) ||
      !/^[a-z0-9.-]+$/.test(source.file)
    )
      throw new Error('Invalid/duplicate dwarf source manifest');
    ids.add(source.id);
    paths.add(source.file);
  }
  const required = [
    ...DWARF_IDS.map((id) => `sbdb-${id}`),
    'jpl-dwarf-physical',
    'jpl-moon-physical',
    'jpl-moon-elements',
    ...DWARF_IDS.map((id) => `nasa-${id}`),
    'sbdb-docs',
    'pluto-pole',
  ];
  if (ids.size !== required.length || required.some((id) => !ids.has(id)))
    throw new Error('Incomplete dwarf source manifest');
  return Object.fromEntries(
    manifest.sources.map((row) => {
      const data = bytes[row.file];
      if (!data || createHash('sha256').update(data).digest('hex') !== row.sha256)
        throw new Error(`Dwarf source SHA mismatch ${row.id}`);
      return [row.id, data.toString('utf8')];
    }),
  );
}
export function buildDwarfSystems(
  manifest: DwarfManifest,
  files: Record<string, string>,
  catalogue: unknown,
): CelestialBody[] {
  const census = satelliteCatalogueSchema.parse(catalogue);
  if (!files['nasa-ceres']?.includes('Ceres does not have any moons.'))
    throw new Error('Ceres explicit zero-moon assertion missing');
  const rows = sourceRows(files['jpl-dwarf-physical']!);
  const moonPhysical = sourceRows(files['jpl-moon-physical']!);
  const moonElements = sourceRows(files['jpl-moon-elements']!);
  const source = (id: string) => {
    const row = manifest.sources.find((s) => s.id === id);
    if (!row) throw new Error(`Missing source ${id}`);
    return row;
  };
  const emptyPhysical = () => ({
    radiusKm: null,
    equatorialRadiusKm: null,
    polarRadiusKm: null,
    massKg: null,
    densityGCm3: null,
    surfaceGravityMs2: null,
    rotationPeriodHours: null,
    axialTiltDeg: null,
  });
  const emptyEnvironment = () => ({
    meanTemperatureK: null,
    minTemperatureK: null,
    maxTemperatureK: null,
    atmosphere: null,
    hasRings: null,
  });
  const result: CelestialBody[] = [];
  const pole = (name: string) => {
    const match = new RegExp(`BODY999_POLE_${name}\\s*=\\s*\\(\\s*([+-]?[\\d.]+)`).exec(files['pluto-pole']!);
    if (!match) throw new Error(`Missing Pluto pole ${name}`);
    return Number(match[1]);
  };
  for (const id of DWARF_IDS) {
    const api = JSON.parse(files[`sbdb-${id}`]!) as SBDB;
    if (
      api.signature.version !== '1.3' ||
      api.object.des !== designations[id] ||
      api.orbit.equinox !== 'J2000'
    )
      throw new Error(`Unexpected SBDB contract ${id}`);
    const en = id[0]!.toUpperCase() + id.slice(1),
      physicalRow = rows.find((r) => r[0] === en);
    if (!physicalRow || physicalRow.length !== 11) throw new Error(`Physical row missing ${id}`);
    const siblings = census.satellites.filter((s) => s.parentId === id);
    const confirmed = api.sat.filter((s) => s.confirmed === 'Y');
    if (confirmed.length !== siblings.length) throw new Error(`Dwarf satellite membership drift ${id}`);
    for (const member of siblings)
      if (
        !confirmed.some((s) =>
          member.iauName ? s.iau_name === member.iauName : member.designations.includes(s.prov_des),
        )
      )
        throw new Error(`Dwarf satellite identity drift ${member.id}`);
    if (confirmed.some((s) => Object.keys(s.orbit).length))
      throw new Error(`Review newly available SBDB satellite orbits ${id}`);
    const provenance: FieldProvenance[] = [];
    const add = (field: string, sourceId: string, note: string, uncertainty?: number) =>
      provenance.push({
        field,
        source: sourceTitle(sourceId),
        sourceUrl: source(sourceId).url,
        retrievedAt: manifest.retrievedAt,
        note,
        ...(uncertainty === undefined ? {} : { uncertainty }),
      });
    const physical = {
      ...emptyPhysical(),
      radiusKm: number(physicalRow[2]!),
      equatorialRadiusKm: number(physicalRow[1]!),
      massKg: number(physicalRow[3]!) * 1e18,
      densityGCm3: number(physicalRow[4]!),
      rotationPeriodHours: number(physicalRow[5]!) * 24,
    };
    for (const [field, index, scale] of [
      ['radiusKm', 2, 1],
      ['equatorialRadiusKm', 1, 1],
      ['massKg', 3, 1e18],
      ['densityGCm3', 4, 1],
      ['rotationPeriodHours', 5, 24],
    ] as const) {
      const cell = physicalRow[index]!;
      const sigma = /±\s*([\d.]+)/.exec(cell);
      add(
        `physical.${field}`,
        'jpl-dwarf-physical',
        `Selected JPL dwarf table: ${cell}; ${field === 'massKg' ? 'table unit 10^18 kg' : field === 'rotationPeriodHours' ? 'sidereal days ×24 hours; signed' : 'km or g/cm³ as labelled'}. Adopted tabulated estimate, not a new literature assessment.`,
        sigma ? Number(sigma[1]) * Math.abs(scale) : undefined,
      );
    }
    const get = (key: string, unit: string | null) => {
      const v = api.orbit.elements.find((e) => e.name === key);
      if (!v || v.units !== unit) throw new Error(`Missing orbital element/units ${id}/${key}`);
      return number(v.value);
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
      epochJdTdb: number(api.orbit.epoch),
    };
    for (const field of Object.keys(orbit))
      add(
        `orbit.${field}`,
        `sbdb-${id}`,
        `SBDB full-prec=1; epoch TDB and equinox J2000 retained; AU ×149597870.7 km (IAU exact AU). Kepler approximation, not a current ephemeris.`,
      );
    const host = census.hosts.find((h) => h.id === id)!;
    add(
      'satellites.knownCount',
      id === 'ceres' ? 'nasa-ceres' : `sbdb-${id}`,
      id === 'ceres'
        ? 'Explicit NASA: Ceres does not have any moons.'
        : 'Confirmed=Y records cross-checked against frozen confirmed membership.',
    );
    add(
      'satellites.knownCountAsOf',
      id === 'ceres' ? 'nasa-ceres' : `sbdb-${id}`,
      'Date of frozen membership/source retrieval.',
    );
    const body = {
      id,
      kind: 'dwarf_planet',
      parentId: 'sun',
      names: { ru: names[id]!, en },
      physical,
      orbit,
      environment: emptyEnvironment(),
      satellites: {
        knownCount: host.count,
        knownCountAsOf: census.asOf,
        featured: siblings.map((s) => s.id),
      },
      highlights: [],
      presentation: { defaultTextureSet: id },
      provenance,
      todo: [
        'TODO(data): physical.polarRadiusKm,axialTiltDeg — not adopted in this dataset.',
        'TODO(data): physical.surfaceGravityMs2 — derived gravity not adopted.',
        'TODO(data): environment.meanTemperatureK,minTemperatureK,maxTemperatureK,atmosphere,hasRings — separate scientific/visual assessment required.',
        'TODO(data): highlights — editorial review remains open.',
      ],
    };
    if (id === 'ceres') {
      if (api.object.orbit_class.code !== 'MBA') throw new Error('Ceres main-belt classification drift');
      add(
        'classification.groups',
        'sbdb-ceres',
        'SBDB orbit class MBA; dwarf-planet status is preserved separately.',
      );
      Object.assign(body, { classification: { groups: ['main_belt'] } });
    }
    result.push(celestialBodySchema.parse(body));
    for (const member of siblings) {
      const moonEn = member.iauName ?? 'S/2015 (136472) 1';
      const moon: CelestialBody = {
        id: member.id,
        kind: 'moon',
        parentId: id,
        names: {
          ru: names[moonEn] ?? moonEn,
          en: moonEn,
          ...(!member.iauName ? { designation: moonEn } : {}),
        },
        physical: emptyPhysical(),
        orbit: null,
        environment: emptyEnvironment(),
        satellites: null,
        highlights: [],
        presentation: { defaultTextureSet: member.id },
        provenance: [],
        todo: [
          'TODO(data): physical.radiusKm,equatorialRadiusKm,polarRadiusKm,massKg,densityGCm3,surfaceGravityMs2,rotationPeriodHours,axialTiltDeg — not adopted; a null is not zero.',
          'TODO(data): environment.meanTemperatureK,minTemperatureK,maxTemperatureK,atmosphere,hasRings — source review required.',
          'TODO(data): highlights — editorial review remains open.',
        ],
      };
      const moonAdd = (field: string, sourceId: string, note: string) =>
        moon.provenance.push({
          field,
          source: sourceTitle(sourceId),
          sourceUrl: source(sourceId).url,
          retrievedAt: manifest.retrievedAt,
          note,
        });
      moonAdd(
        'names.en',
        `sbdb-${id}`,
        'Confirmed=Y satellite identity, cross-checked against the frozen confirmed catalogue; no official name invented.',
      );
      moonAdd(
        'parentId',
        `sbdb-${id}`,
        'Parent designation checked against this SBDB primary and the frozen stable ID.',
      );
      if (id === 'makemake') {
        moon.names.aliases = ['MK 2', 'MK2', 'спутник Макемаке'];
        moonAdd(
          'names.aliases',
          'nasa-makemake',
          'MK 2 is a NASA-described nickname; official designation is retained. Russian search phrase is editorial.',
        );
      }
      if (id === 'pluto') {
        const p = moonPhysical.find((r) => r[0] === 'Pluto' && r[1] === moonEn),
          o = moonElements.find((r) => r[1] === 'Pluto' && r[2] === moonEn);
        if (
          !p ||
          p.length !== 12 ||
          !o ||
          o.length !== 20 ||
          o[4] !== 'PLU060' ||
          o[5] !== 'equatorial' ||
          o[6] !== '2000-01-01.5'
        )
          throw new Error(`Pluto satellite source row changed ${moonEn}`);
        moon.physical.radiusKm = number(p[6]!);
        moonAdd(
          'physical.radiusKm',
          'jpl-moon-physical',
          `Volume-equivalent mean radius ${p[6]}±${p[7]} km; reference ${p[8]}. No density or GM-derived mass adopted in this first integration.`,
        );
        moon.provenance.at(-1)!.uncertainty = number(p[7]!);
        moon.todo[0] =
          'TODO(data): physical.equatorialRadiusKm,polarRadiusKm,massKg,densityGCm3,surfaceGravityMs2,rotationPeriodHours,axialTiltDeg — not adopted; tabulated density/GM require separate consistency review.';
        moon.orbit = {
          semiMajorAxisKm: number(o[7]!),
          eccentricity: number(o[8]!),
          argumentOfPeriapsisDeg: number(o[9]!),
          meanAnomalyAtEpochDeg: number(o[10]!),
          inclinationDeg: number(o[11]!),
          longitudeOfAscendingNodeDeg: number(o[12]!),
          orbitalPeriodDays: number(o[13]!),
          epoch: '2000-01-01.5 TDB',
          referenceFrame: 'Pluto equatorial plane; node origin at ICRF-equator intersection',
          epochJdTdb: 2451545,
          framePoleRaDeg: pole('RA'),
          framePoleDecDeg: pole('DEC'),
        };
        for (const field of Object.keys(moon.orbit))
          moonAdd(
            `orbit.${field}`,
            field.startsWith('framePole') ? 'pluto-pole' : 'jpl-moon-elements',
            field.startsWith('framePole')
              ? 'NAIF PCK00011 BODY999 pole, ICRF; fixed at J2000.'
              : 'Complete PLU060 mean-element row; epoch TDB. Mean elements are not accurate ephemerides.',
          );
      } else
        moon.todo.push(
          'TODO(data): orbit — this SBDB satellite record provides no orbital parameters; scene placement is static and explicitly schematic.',
        );
      result.push(celestialBodySchema.parse(moon));
    }
  }
  if (result.length !== 14) throw new Error('Expected five dwarfs and nine confirmed satellites');
  return result;
}
