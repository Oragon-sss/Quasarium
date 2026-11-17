/**
 * Keeps docs/atlas/plan.json `liveMaterial` equal to the scene's real choice:
 * an active observed map, or a disclosed procedural model. Run with --write.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { hasActiveMap } from '../src/visual/bodies/surfaceMaps';

const path = 'docs/atlas/plan.json';
const plan = JSON.parse(readFileSync(path, 'utf8')) as {
  bodies: Array<{ id: string; liveMaterial: string }>;
};
let changed = 0;
for (const row of plan.bodies) {
  const next = hasActiveMap(row.id) ? 'mapped' : 'procedural';
  if (row.liveMaterial !== next) {
    row.liveMaterial = next;
    changed++;
  }
}
if (changed && !process.argv.includes('--write'))
  throw Error(`${changed} plan rows differ from live materials`);
if (changed) writeFileSync(path, JSON.stringify(plan, null, 2) + '\n');
console.log(`liveMaterial: ${plan.bodies.length} rows, ${changed} updated: PASS`);
