/**
 * Scientific data validator.
 *
 * Enforces docs/05-data-model.md, section 5. The rule it exists for above all
 * others: a field with a value must have a source. No verified source means
 * null. An educational atlas that invents numbers has no reason to exist.
 *
 * Runs in CI. Exits non-zero on any violation.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateCatalogue } from '../src/data/schema/celestialBody';

const BODIES_DIR = 'src/data/bodies';
const MAX_PROVENANCE_AGE_MONTHS = 24;

/** Bodies the MVP is required to ship (docs/01-master-brief.md, section 3). */
const REQUIRED_BODIES = [
  'sun',
  'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune',
  'moon',
  'phobos', 'deimos',
  'io', 'europa', 'ganymede', 'callisto',
  'titan', 'enceladus', 'rhea', 'dione', 'iapetus',
  'miranda', 'ariel', 'titania', 'oberon',
  'triton',
];

const problems: string[] = [];
const warnings: string[] = [];

if (!existsSync(BODIES_DIR)) {
  console.error(`FAIL: ${BODIES_DIR} does not exist`);
  process.exit(1);
}

const files = readdirSync(BODIES_DIR).filter((name) => name.endsWith('.json'));

if (files.length === 0) {
  console.error(`FAIL: no body files in ${BODIES_DIR}`);
  process.exit(1);
}

// --- parse ------------------------------------------------------------------

const rawBodies: unknown[] = [];

for (const file of files) {
  const path = join(BODIES_DIR, file);
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8')) as { id?: unknown };
    if (parsed.id !== file.replace(/\.json$/, '')) {
      problems.push(`${file}: id "${String(parsed.id)}" does not match the filename`);
    }
    rawBodies.push(parsed);
  } catch (error) {
    problems.push(`${file}: not valid JSON (${(error as Error).message})`);
  }
}

// --- schema and relations ---------------------------------------------------

const { bodies, errors } = validateCatalogue(rawBodies);
problems.push(...errors);

// --- catalogue completeness -------------------------------------------------

const present = new Set(bodies.map((body) => body.id));
for (const required of REQUIRED_BODIES) {
  if (!present.has(required)) {
    problems.push(`the MVP catalogue is missing "${required}"`);
  }
}

// --- per-body domain checks -------------------------------------------------

const monthsSince = (isoDate: string): number | null => {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return null;
  return (Date.now() - parsed) / (1000 * 60 * 60 * 24 * 30.44);
};

for (const body of bodies) {
  // Density must agree with mass and radius where all three are present.
  // This is the check that catches a unit slip, which is the most likely way
  // for a wrong number to look entirely plausible.
  const { radiusKm, massKg, densityGCm3 } = body.physical;
  if (radiusKm !== null && massKg !== null && densityGCm3 !== null) {
    const volumeCm3 = (4 / 3) * Math.PI * (radiusKm * 1e5) ** 3;
    const derived = (massKg * 1000) / volumeCm3;
    const deviation = Math.abs(derived - densityGCm3) / densityGCm3;

    // 5% allows for non-spherical bodies and published rounding; a unit error
    // would be off by orders of magnitude, not percent.
    if (deviation > 0.05) {
      problems.push(
        `${body.id}: density ${densityGCm3} g/cm3 disagrees with mass and radius ` +
          `(they imply ${derived.toFixed(4)}, a ${(deviation * 100).toFixed(1)}% difference) — likely a unit error`,
      );
    }
  }

  // A moon must orbit something that is not another moon.
  if (body.kind === 'moon') {
    const parent = bodies.find((candidate) => candidate.id === body.parentId);
    if (parent && parent.kind === 'moon') {
      problems.push(`${body.id}: a moon cannot orbit another moon`);
    }
  }

  // Provenance hygiene.
  for (const entry of body.provenance) {
    const age = monthsSince(entry.retrievedAt);
    if (age === null) {
      problems.push(`${body.id}: provenance for ${entry.field} has an unparseable retrievedAt`);
    } else if (age > MAX_PROVENANCE_AGE_MONTHS) {
      warnings.push(`${body.id}: ${entry.field} was retrieved ${Math.round(age)} months ago`);
    }
  }

  const sourcedFields = new Set(body.provenance.map((entry) => entry.field));
  if (sourcedFields.size !== body.provenance.length) {
    problems.push(`${body.id}: duplicate provenance entries for the same field`);
  }

  // Gaps must be declared, not silent.
  if (body.physical.massKg === null && !body.todo.some((item) => item.includes('massKg'))) {
    warnings.push(`${body.id}: massKg is null but no todo entry explains why`);
  }
}

// --- report -----------------------------------------------------------------

const totalValues = bodies.reduce((sum, body) => sum + body.provenance.length, 0);
const totalGaps = bodies.reduce((sum, body) => sum + body.todo.length, 0);

console.log(`validate-data: ${bodies.length} bodies, ${totalValues} sourced values, ${totalGaps} declared gaps`);

for (const warning of warnings) {
  console.warn(`  WARN  ${warning}`);
}

if (problems.length > 0) {
  console.error('');
  for (const problem of problems) {
    console.error(`  FAIL  ${problem}`);
  }
  console.error(`\n${problems.length} problem(s). See docs/05-data-model.md.`);
  process.exit(1);
}

console.log('  OK    catalogue schema and recorded provenance passed; check:atlas audits null coverage separately');
