/**
 * P1-03: environment and rotation fields from the NASA NSSDCA Planetary Fact
 * Sheet, applied as a layer on top of every earlier generator.
 *
 * Only fills fields that are still null; never overwrites a value another
 * generator already sourced. Applying it twice is a no-op, which is what the
 * check relies on.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { celestialBodySchema, type CelestialBody } from '../src/data/schema/celestialBody';

export const FACTSHEET_ROOT = 'data/raw-snapshots/p1-03-factsheets-2026-11-17';
const RETRIEVED = '2026-11-17';
const TABLE_URL = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';
const SOURCE = 'NASA NSSDCA — Planetary Fact Sheet (D. R. Williams)';

/** Column header in the comparative table → atlas id. */
const COLUMNS: Record<string, string> = {
  MERCURY: 'mercury',
  VENUS: 'venus',
  EARTH: 'earth',
  MOON: 'moon',
  MARS: 'mars',
  JUPITER: 'jupiter',
  SATURN: 'saturn',
  URANUS: 'uranus',
  NEPTUNE: 'neptune',
  PLUTO: 'pluto',
};

/**
 * Plain-language summaries for the reader. Each lists the substrings of the
 * raw per-body page it was written from, so the check fails if the page text
 * no longer supports it.
 */
const ATMOSPHERE: Record<string, { text: string; evidence: string[] }> = {
  mercury: {
    text: 'Почти вакуум: очень тонкая экзосфера из натрия, магния, кислорода, водорода и калия',
    evidence: ['surface bounded exosphere', 'Sodium', 'Magnesium', 'Potassium'],
  },
  venus: {
    text: 'Очень плотная: углекислый газ 96,5%, азот 3,5%; давление у поверхности 92 бара',
    evidence: ['96.5% Carbon Dioxide', '3.5% Nitrogen', '92 bars'],
  },
  earth: {
    text: 'Азот 78%, кислород 21%, аргон около 1%; водяной пар около 1%',
    evidence: ['78.08% Nitrogen', '20.95% Oxygen', 'Argon (Ar) - 9340', 'about 1%'],
  },
  mars: {
    text: 'Разреженная: углекислый газ 95%, азот 2,6%, аргон 1,9%; давление около 6 миллибар',
    evidence: ['95.1%', '2.59%', '1.94%', '6.36 mb'],
  },
  jupiter: {
    text: 'Водород 90%, гелий 10%; немного метана и аммиака',
    evidence: ['(H2) - 89.8%', '(He) - 10.2%', 'Methane', 'Ammonia'],
  },
  saturn: {
    text: 'Водород 96%, гелий 3%; немного метана и аммиака',
    evidence: ['(H2) - 96.3%', '(He) - 3.25%', 'Methane', 'Ammonia'],
  },
  uranus: {
    text: 'Водород 82,5%, гелий 15%, метан 2,3%',
    evidence: ['(H2) - 82.5%', '(He) - 15.2%', '(CH4) - 2.3%'],
  },
  neptune: {
    text: 'Водород 80%, гелий 19%, метан 1,5%',
    evidence: ['(H2) - 80.0%', '(He) - 19.0%', '(CH4) 1.5%'],
  },
  pluto: {
    text: 'Очень тонкая: азот 99%, метан 0,5%, угарный газ 0,05%',
    evidence: ['99% Nitrogen', '0.5% Methane', '0.05% Carbon Monoxide'],
  },
};

interface Row {
  obliquity: number;
  meanTempC: number;
  rings: boolean;
  gravity: number;
  rotationHours: number;
}

function verifiedSources(): Record<string, string> {
  const manifest = JSON.parse(readFileSync(FACTSHEET_ROOT + '/manifest.json', 'utf8')) as {
    sources: Array<{ file: string; sha256: string }>;
  };
  const out: Record<string, string> = {};
  for (const s of manifest.sources) {
    const bytes = readFileSync(FACTSHEET_ROOT + '/' + s.file);
    if (createHash('sha256').update(bytes).digest('hex') !== s.sha256)
      throw Error('Fact sheet SHA ' + s.file);
    out[s.file] = bytes.toString('latin1');
  }
  return out;
}

const text = (s: string) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

export function parseComparativeTable(page: string): Record<string, Row> {
  const rows = [...page.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) =>
    [...m[1]!.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => text(c[1]!)),
  );
  const header = rows.find((r) => r.includes('MERCURY'));
  if (!header) throw Error('Fact sheet header');
  const find = (label: string) => {
    const row = rows.find((r) => r[0]?.startsWith(label));
    if (!row) throw Error('Fact sheet row ' + label);
    return row;
  };
  const num = (v: string) => {
    const n = Number(v.replace(/[,*]/g, ''));
    if (!Number.isFinite(n)) throw Error('Fact sheet number ' + v);
    return n;
  };
  const obliquity = find('Obliquity to Orbit');
  const temp = find('Mean Temperature');
  const rings = find('Ring System');
  const gravity = find('Gravity');
  const rotation = find('Rotation Period');
  const out: Record<string, Row> = {};
  header.forEach((name, i) => {
    const id = COLUMNS[name];
    if (!id) return;
    if (!['Yes', 'No'].includes(rings[i]!)) throw Error('Ring cell ' + name);
    out[id] = {
      obliquity: num(obliquity[i]!),
      meanTempC: num(temp[i]!),
      rings: rings[i] === 'Yes',
      gravity: num(gravity[i]!),
      rotationHours: num(rotation[i]!),
    };
  });
  if (Object.keys(out).length !== 10) throw Error('Fact sheet columns');
  return out;
}

/** Drops the filled field names from TODO lines, keeping the reason text. */
function pruneTodo(todo: string[], filled: Set<string>): string[] {
  const out: string[] = [];
  for (const line of todo) {
    const m = /^TODO\(data\): ([^ ]+) — (.*)$/.exec(line);
    if (!m) {
      out.push(line);
      continue;
    }
    let group = '';
    const fields = m[1]!.split(',').map((f) => {
      if (f.includes('.')) group = f.slice(0, f.indexOf('.') + 1);
      return f.includes('.') ? f : group + f;
    });
    const left = fields.filter((f) => !filled.has(f));
    if (left.length === fields.length) out.push(line);
    else if (left.length) out.push(`TODO(data): ${left.join(',')} — ${m[2]}`);
  }
  return out;
}

let cache: { table: Record<string, Row>; pages: Record<string, string> } | null = null;
function load() {
  if (!cache) {
    const pages = verifiedSources();
    cache = { table: parseComparativeTable(pages['factsheet.html']!), pages };
    for (const [id, a] of Object.entries(ATMOSPHERE)) {
      const page = text(pages[id + 'fact.html'] ?? '');
      for (const e of a.evidence) if (!page.includes(e)) throw Error(`Atmosphere evidence ${id}: ${e}`);
    }
  }
  return cache;
}

export const FACTSHEET_IDS = Object.values(COLUMNS);

export function applyFactsheet(body: CelestialBody): CelestialBody {
  if (!FACTSHEET_IDS.includes(body.id)) return body;
  const { table } = load();
  const row = table[body.id]!;
  const next = structuredClone(body);
  const filled = new Set<string>();
  const provenance = [...next.provenance];
  const set = (path: string, value: number | string | boolean, note: string, url = TABLE_URL) => {
    const [group, key] = path.split('.') as ['physical' | 'environment', string];
    const target = next[group] as Record<string, unknown>;
    if (target[key] !== null) return;
    if (provenance.some((p) => p.field === path)) return;
    target[key] = value;
    filled.add(path);
    provenance.push({ field: path, source: SOURCE, sourceUrl: url, retrievedAt: RETRIEVED, note });
  };
  set(
    'physical.axialTiltDeg',
    row.obliquity,
    'Obliquity to orbit from the comparative table; values above 90° mean retrograde rotation.',
  );
  set(
    'environment.meanTemperatureK',
    Math.round((row.meanTempC + 273.15) * 100) / 100,
    ['jupiter', 'saturn', 'uranus', 'neptune'].includes(body.id)
      ? `Published as ${row.meanTempC} °C, the temperature at the 1 bar level (no solid surface); converted with +273.15.`
      : `Published as ${row.meanTempC} °C mean temperature; converted with +273.15. Local day/night values differ widely.`,
  );
  set('environment.hasRings', row.rings, 'Ring System? row of the comparative table.');
  if (body.id === 'moon' || body.id === 'pluto')
    set('physical.surfaceGravityMs2', row.gravity, 'Rounded comparative-table value.');
  if (body.id === 'moon')
    set(
      'physical.rotationPeriodHours',
      row.rotationHours,
      'Comparative-table rotation period; equals the orbital period because the Moon is tidally locked.',
    );
  const atmosphere = ATMOSPHERE[body.id];
  if (atmosphere)
    set(
      'environment.atmosphere',
      atmosphere.text,
      'Plain-language Russian summary, percentages rounded from the per-body fact sheet.',
      `https://nssdc.gsfc.nasa.gov/planetary/factsheet/${body.id}fact.html`,
    );
  if (body.id === 'moon')
    set(
      'environment.atmosphere',
      'Почти вакуум: давление ночью около 3·10⁻¹⁵ бар',
      'Night-time surface pressure from the per-body fact sheet.',
      'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html',
    );
  if (!filled.size) return body;
  return celestialBodySchema.parse({ ...next, provenance, todo: pruneTodo(next.todo, filled) });
}

export function checkMoonAtmosphereEvidence(): void {
  if (!text(load().pages['moonfact.html']!).includes('3 x 10-15 bar')) throw Error('Moon pressure evidence');
}
