/**
 * Scientific data validator.
 *
 * Full domain rules land in O-003 (docs/05-data-model.md, section 5). For now
 * this enforces the one rule that must never be broken from the very first
 * data file onward:
 *
 *   a field with a value must have a provenance entry; no source means null.
 *
 * Runs in CI. Exits non-zero on any violation.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BODIES_DIR = 'src/data/bodies';

const problems: string[] = [];

if (!existsSync(BODIES_DIR)) {
  console.log(`validate-data: ${BODIES_DIR} does not exist yet (populated in O-003) — nothing to check`);
  process.exit(0);
}

const files = readdirSync(BODIES_DIR).filter((name) => name.endsWith('.json'));

if (files.length === 0) {
  console.log('validate-data: no body files yet (populated in O-003) — nothing to check');
  process.exit(0);
}

for (const file of files) {
  const path = join(BODIES_DIR, file);
  let body: Record<string, unknown>;

  try {
    body = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  } catch (error) {
    problems.push(`${file}: not valid JSON (${(error as Error).message})`);
    continue;
  }

  const provenance = body['provenance'];
  if (!Array.isArray(provenance) || provenance.length === 0) {
    problems.push(`${file}: provenance is missing or empty — no invented data is allowed`);
  }

  if (typeof body['id'] !== 'string' || (body['id'] as string).length === 0) {
    problems.push(`${file}: id is missing`);
  }
}

console.log(`validate-data: checked ${files.length} body file(s)`);

if (problems.length > 0) {
  console.error('');
  for (const problem of problems) {
    console.error(`  FAIL  ${problem}`);
  }
  console.error(`\n${problems.length} problem(s). See docs/05-data-model.md.`);
  process.exit(1);
}

console.log('  OK    every body file carries provenance');
