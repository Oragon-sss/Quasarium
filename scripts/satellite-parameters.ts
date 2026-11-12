import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { SatelliteCatalogue } from '../src/data/schema/satelliteCatalogue';

export const PARAMETER_ROOT = 'data/raw-snapshots/e5c-parameters-2026-11-12';
export const PARAMETER_DATE = '2026-11-12';
export const PARAMETER_URLS = {
  elements: 'https://ssd.jpl.nasa.gov/sats/elem/',
  physical: 'https://ssd.jpl.nasa.gov/sats/phys_par/',
} as const;
export type Measurement = { value: number; sigma: number | null; upperLimit: boolean; reference: string };
export type SatelliteParameters = {
  id: string;
  orbits: Array<{
    sourceName: string;
    code: string;
    model: string;
    frame: 'ecliptic' | 'equatorial' | 'Laplace';
    epochTdb: string;
    aKm: number;
    e: number;
    periapsisDeg: number;
    meanAnomalyDeg: number;
    inclinationDeg: number;
    nodeDeg: number;
    periodDays: number;
    apsisPeriodYears: number | null;
    nodePeriodYears: number | null;
    poleRaDeg: number | null;
    poleDecDeg: number | null;
    tiltDeg: number | null;
    reference: string;
  }>;
  physical: {
    sourceName: string;
    code: string;
    gmKm3S2: Measurement | null;
    radiusKm: Measurement | null;
    densityGCm3: Measurement | null;
  } | null;
};
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/^s(\d{4})_([jsun])_?(\d+)$/, 's/$1$2$3')
    .replace(/\s+/g, '');
const clean = (s: string) =>
  s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/** JPL's physical table intentionally omits some </td> tags; split at opening cells. */
export function parameterRows(html: string, id: string, columns: number): string[][] {
  const tables = [
    ...html.matchAll(new RegExp(`<table id="${id}"[^>]*>[\\s\\S]*?<tbody>([\\s\\S]*?)<\\/tbody>`, 'g')),
  ];
  if (tables.length !== 1) throw new Error(`Expected one ${id} table`);
  const rows = [...tables[0]![1]!.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((m) =>
    m[1]!
      .split(/<td\b[^>]*>/)
      .slice(1)
      .map(clean),
  );
  if (!rows.length || rows.some((r) => r.length !== columns)) throw new Error(`Column drift: ${id}`);
  return rows;
}
function numeric(text: string, nullable = false): number | null {
  if (nullable && ['', '-', 'n/a'].includes(text)) return null;
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text))
    throw new Error(`Invalid numeric cell: ${text}`);
  const value = Number(text);
  if (!Number.isFinite(value)) throw new Error('Non-finite parameter');
  return value;
}
function bounded(text: string, min: number, max: number, openMin = false, openMax = false) {
  const n = numeric(text)!;
  if (n < min || n > max || (openMin && n === min) || (openMax && n === max))
    throw new Error(`Parameter out of range: ${text}`);
  return n;
}
function measurement(cells: string[], start: number): Measurement | null {
  const text = cells[start]!;
  const sigma = numeric(cells[start + 1]!, true);
  if (sigma !== null && sigma < 0) throw new Error('Negative uncertainty');
  if (text === 'n/a' || text === '') {
    if (sigma !== null) throw new Error('Uncertainty without measurement');
    return null;
  }
  return {
    value: bounded(text.replace(/^</, ''), 0, Infinity, start !== 3),
    sigma,
    upperLimit: text.startsWith('<'),
    reference: cells[start + 2]!,
  };
}

/** Identity crosswalk scoped to a frozen parent + official name/designation. Never creates IDs. */
export function buildSatelliteParameters(catalogue: SatelliteCatalogue, elements: string, physical: string) {
  const records: SatelliteParameters[] = catalogue.satellites.map((s) => ({
    id: s.id,
    orbits: [],
    physical: null,
  }));
  const crosswalk: Array<{ id: string; parent: string; sourceName: string; code: string; table: string }> =
    [];
  const resolve = (parent: string, name: string, code: string, table: 'orbit' | 'physical') => {
    // JPL still carries the historical spelling Magaclite in its elements row.
    // Explicit code519 + Jupiter XIX mapping, not fuzzy matching or an ID rename.
    // NAIF correction: https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/FORTRAN/info/whatsnew.html
    const lookup =
      parent === 'Jupiter' && name === 'Magaclite' && code === '519'
        ? 'Megaclite'
        : parent === 'Jupiter' && name === 'Philophrosyn' && code === '558'
          ? 'Philophrosyne'
          : name;
    const matches = catalogue.satellites.filter(
      (s) =>
        s.parentId === parent.toLowerCase() &&
        [s.iauName, ...s.designations].some((n) => n && normalize(n) === normalize(lookup)),
    );
    if (matches.length !== 1) throw new Error(`Unresolved/ambiguous source identity: ${parent}/${name}`);
    const record = records.find((r) => r.id === matches[0]!.id)!;
    if (table === 'physical' && record.physical) throw new Error(`Duplicate ${table}: ${record.id}`);
    const previous = crosswalk.find((c) => c.id === record.id);
    if (previous && previous.code !== code) throw new Error(`JPL code conflict: ${record.id}`);
    if (crosswalk.some((c) => c.parent === parent.toLowerCase() && c.code === code && c.id !== record.id))
      throw new Error(`JPL code reused for another identity: ${code}`);
    crosswalk.push({ id: record.id, parent: parent.toLowerCase(), sourceName: name, code, table });
    return record;
  };
  for (const c of parameterRows(elements, 'sat_elem', 20)) {
    const r = resolve(c[1]!, c[2]!, c[3]!, 'orbit');
    if (!['ecliptic', 'equatorial', 'Laplace'].includes(c[5]!))
      throw new Error(`Unknown reference plane: ${c[5]}`);
    if (!/^\d{4}-\d{2}-\d{2}(?:\.\d+)?$/.test(c[6]!)) throw new Error(`Unknown TDB epoch: ${c[6]}`);
    const poleRaDeg = numeric(c[16]!, true),
      poleDecDeg = numeric(c[17]!, true),
      tiltDeg = numeric(c[18]!, true);
    if ((poleRaDeg === null) !== (poleDecDeg === null) || (c[5] === 'Laplace' && poleRaDeg === null))
      throw new Error('Incomplete Laplace pole');
    if (poleRaDeg !== null && (poleRaDeg < 0 || poleRaDeg >= 360 || Math.abs(poleDecDeg!) > 90))
      throw new Error('Invalid reference pole');
    if (tiltDeg !== null && (tiltDeg < 0 || tiltDeg > 180)) throw new Error('Invalid plane tilt');
    if (r.orbits.some((o) => o.model === c[4] && o.frame === c[5] && o.epochTdb === c[6]))
      throw new Error(`Duplicate orbit solution: ${r.id}`);
    r.orbits.push({
      sourceName: c[2]!,
      code: c[3]!,
      model: c[4]!,
      frame: c[5] as SatelliteParameters['orbits'][number]['frame'],
      epochTdb: c[6]!,
      aKm: bounded(c[7]!, 0, Infinity, true),
      e: bounded(c[8]!, 0, 1, false, true),
      periapsisDeg: bounded(c[9]!, -360, 360),
      meanAnomalyDeg: bounded(c[10]!, -360, 360),
      inclinationDeg: bounded(c[11]!, 0, 180),
      nodeDeg: bounded(c[12]!, -360, 360),
      periodDays: bounded(c[13]!, 0, Infinity, true),
      apsisPeriodYears: numeric(c[14]!, true),
      nodePeriodYears: numeric(c[15]!, true),
      poleRaDeg,
      poleDecDeg,
      tiltDeg,
      reference: c[19]!,
    });
  }
  for (const c of parameterRows(physical, 'sat_phys_par', 12)) {
    const r = resolve(c[0]!, c[1]!, c[2]!, 'physical');
    r.physical = {
      sourceName: c[1]!,
      code: c[2]!,
      gmKm3S2: measurement(c, 3),
      radiusKm: measurement(c, 6),
      densityGCm3: measurement(c, 9),
    };
  }
  return {
    version: 1,
    retrievedAt: PARAMETER_DATE,
    identityAsOf: catalogue.asOf,
    sources: PARAMETER_URLS,
    records,
    crosswalk,
  };
}

export function loadSatelliteParameters() {
  const manifest = JSON.parse(readFileSync(`${PARAMETER_ROOT}/manifest.json`, 'utf8')) as {
    retrievedAt: string;
    sources: Array<{ file: string; sha256: string; url: string }>;
  };
  if (manifest.retrievedAt !== PARAMETER_DATE || manifest.sources.length !== 2)
    throw new Error('Expected dated pair of parameter sources');
  const sources = (['elements', 'physical'] as const).map((key) => {
    const source = manifest.sources.filter((s) => s.file === `${key}.html` && s.url === PARAMETER_URLS[key]);
    if (source.length !== 1) throw new Error(`Missing/duplicate source: ${key}`);
    const bytes = readFileSync(`${PARAMETER_ROOT}/${key}.html`);
    if (createHash('sha256').update(bytes).digest('hex') !== source[0]!.sha256)
      throw new Error(`Source integrity: ${key}`);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  });
  const catalogue = JSON.parse(
    readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8'),
  ) as SatelliteCatalogue;
  return buildSatelliteParameters(catalogue, sources[0]!, sources[1]!);
}
