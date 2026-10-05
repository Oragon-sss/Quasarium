/**
 * asset-license-check
 *
 * Enforces the release rule from docs/06-assets-licensing.md:
 *   no external asset without clear provenance and licence status ships.
 *
 * Runs in CI. Exits non-zero on any violation.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { surfaceMaps } from '../src/visual/bodies/surfaceMaps';

const REGISTRY_PATH = 'assets/licenses/asset-registry.csv';
const ASSET_ROOT = 'public/assets';
const MAX_VERIFICATION_AGE_MONTHS = 12;

const REQUIRED_COLUMNS = [
  'asset_id',
  'file',
  'source_url',
  'source_org',
  'license',
  'commercial_use_status',
  'required_credit',
  'retrieved_at',
  'verification_date',
] as const;

const VALID_STATUSES = ['allowed', 'restricted', 'unclear', 'blocked'] as const;

interface RegistryRow {
  readonly line: number;
  readonly values: Record<string, string>;
}

const problems: string[] = [];
const warnings: string[] = [];

/** Minimal CSV reader: handles quoted fields containing commas. */
function parseCsv(text: string): { header: string[]; rows: RegistryRow[] } {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) return { header: [], rows: [] };

  const splitLine = (line: string): string[] => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const header = splitLine(lines[0] ?? '');
  const rows: RegistryRow[] = lines.slice(1).map((line, index) => {
    const cells = splitLine(line);
    const values: Record<string, string> = {};
    header.forEach((column, columnIndex) => {
      values[column] = cells[columnIndex] ?? '';
    });
    return { line: index + 2, values };
  });

  return { header, rows };
}

function listFilesRecursively(root: string): string[] {
  if (!existsSync(root)) return [];

  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) {
        walk(full);
      } else {
        found.push(relative('.', full).split(sep).join('/'));
      }
    }
  };
  walk(root);
  return found;
}

function monthsSince(isoDate: string): number | null {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return null;
  return (Date.now() - parsed) / (1000 * 60 * 60 * 24 * 30.44);
}

// --- registry itself --------------------------------------------------------

if (!existsSync(REGISTRY_PATH)) {
  console.error(`FAIL: registry missing at ${REGISTRY_PATH}`);
  process.exit(1);
}

const { header, rows } = parseCsv(readFileSync(REGISTRY_PATH, 'utf8'));

for (const column of REQUIRED_COLUMNS) {
  if (!header.includes(column)) {
    problems.push(`registry is missing the required column "${column}"`);
  }
}

const isProductionBuild = process.env['NODE_ENV'] === 'production' || process.env['CI_RELEASE'] === 'true';
const registeredFiles = new Set<string>();
const seenIds = new Set<string>();

for (const row of rows) {
  const id = row.values['asset_id'] ?? '';
  const file = row.values['file'] ?? '';
  const status = row.values['commercial_use_status'] ?? '';
  const sourceOrg = row.values['source_org'] ?? '';
  const sourceUrl = row.values['source_url'] ?? '';

  if (id.length === 0) {
    problems.push(`line ${row.line}: asset_id is empty`);
    continue;
  }
  if (seenIds.has(id)) {
    problems.push(`line ${row.line}: duplicate asset_id "${id}"`);
  }
  seenIds.add(id);

  if (!VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
    problems.push(
      `line ${row.line}: commercial_use_status "${status}" is not one of ${VALID_STATUSES.join(', ')}`,
    );
  }

  // unclear = blocked for a project treated as potentially commercial (Q7).
  if (isProductionBuild && (status === 'unclear' || status === 'blocked')) {
    problems.push(
      `line ${row.line}: asset "${id}" has status "${status}" and must not ship in a production build`,
    );
  }

  const isExternal = sourceOrg !== 'own' && sourceOrg !== 'Kimi K3';
  if (isExternal && sourceUrl.length === 0) {
    problems.push(`line ${row.line}: external asset "${id}" has no source_url`);
  }
  if (file.startsWith('public/assets/surfaces/') && row.values['required_credit'] === 'yes') {
    const credit = surfaceMaps[row.values['object_id'] ?? ''];
    if (!credit?.credit || !credit.source || !credit.licenseUrl) {
      problems.push(`line ${row.line}: required surface credit is not exposed in the object's card`);
    }
  }

  if (file.length > 0 && file !== 'reference-only') {
    registeredFiles.add(file);
    if (!existsSync(file)) {
      problems.push(`line ${row.line}: registry points at a missing file "${file}"`);
    }
  }

  const age = monthsSince(row.values['verification_date'] ?? '');
  if (age === null) {
    problems.push(`line ${row.line}: verification_date is missing or unparseable`);
  } else if (age > MAX_VERIFICATION_AGE_MONTHS) {
    warnings.push(`asset "${id}" was last verified ${Math.round(age)} months ago`);
  }
}

// --- files on disk that nobody registered -----------------------------------

for (const file of listFilesRecursively(ASSET_ROOT)) {
  if (!registeredFiles.has(file)) {
    problems.push(`file "${file}" is not registered in ${REGISTRY_PATH}`);
  }
}

// --- report -----------------------------------------------------------------
const surfaceProvenancePath = 'assets/licenses/surface-provenance.json';
if (existsSync(surfaceProvenancePath)) {
  const derivatives = JSON.parse(readFileSync(surfaceProvenancePath, 'utf8')) as Array<{
    file: string;
    sha256: string;
    bytes: number;
  }>;
  for (const item of derivatives) {
    if (!registeredFiles.has(item.file) || !existsSync(item.file)) {
      problems.push(`surface derivative "${item.file}" is missing or unregistered`);
      continue;
    }
    const bytes = readFileSync(item.file);
    if (bytes.length !== item.bytes || createHash('sha256').update(bytes).digest('hex') !== item.sha256) {
      problems.push(`surface derivative "${item.file}" differs from its pinned SHA-256`);
    }
  }
}

console.log(
  `asset-license-check: ${rows.length} registry row(s), ${registeredFiles.size} registered file(s)`,
);

for (const warning of warnings) {
  console.warn(`  WARN  ${warning}`);
}

if (problems.length > 0) {
  console.error('');
  for (const problem of problems) {
    console.error(`  FAIL  ${problem}`);
  }
  console.error(`\n${problems.length} problem(s). See docs/06-assets-licensing.md.`);
  process.exit(1);
}

console.log('  OK    every asset has provenance and a licence status');
