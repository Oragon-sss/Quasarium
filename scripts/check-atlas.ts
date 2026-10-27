import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { validateCatalogue } from '../src/data/schema/celestialBody';
import { atlasPlanSchema, renderAtlas, validatePlan } from './atlas-audit';

const plan = atlasPlanSchema.parse(JSON.parse(readFileSync('docs/atlas/plan.json', 'utf8')));
const catalogue = validateCatalogue(
  readdirSync('src/data/bodies')
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => JSON.parse(readFileSync(`src/data/bodies/${file}`, 'utf8')) as unknown),
);
const errors = [...catalogue.errors, ...validatePlan(plan, catalogue.bodies)];
for (const file of Object.values(plan.evidence))
  if (!existsSync(file)) errors.push(`missing evidence: ${file}`);
for (const component of plan.expansion?.components ?? [])
  if (component.implementation && !existsSync(component.implementation))
    errors.push(`missing component implementation evidence: ${component.implementation}`);
for (const candidate of plan.proposed)
  if (candidate.dataFile && !existsSync(candidate.dataFile))
    errors.push(`missing prepared data: ${candidate.dataFile}`);
if (errors.length > 0) throw new Error(errors.join('\n'));

const result = renderAtlas(plan, catalogue.bodies);
for (const [file, content] of [
  ['docs/atlas/README.md', result.markdown],
  ['docs/atlas/gaps.json', result.gaps],
] as const) {
  if (process.argv.includes('--write')) writeFileSync(file, content, 'utf8');
  else if (!existsSync(file) || readFileSync(file, 'utf8').replace(/\r\n/gu, '\n') !== content) {
    throw new Error(`${file} differs from catalogue/plan; run pnpm atlas:update and review the change`);
  }
}
console.log(
  `atlas-check: ${catalogue.bodies.length} bodies; every TODO and null audited; scope ${plan.scopeDecision}`,
);
