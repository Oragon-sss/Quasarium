import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { validateCatalogue } from '../src/data/schema/celestialBody';
import { satelliteCatalogueSchema } from '../src/data/schema/satelliteCatalogue';
import type { SatelliteParameters } from './satellite-parameters';
import { auditSystem } from './system-audit';

const catalogue = validateCatalogue(
  readdirSync('src/data/bodies')
    .sort()
    .filter((f) => f.endsWith('.json'))
    .map((file) => JSON.parse(readFileSync(`src/data/bodies/${file}`, 'utf8')) as unknown),
);
if (catalogue.errors.length) throw Error(catalogue.errors.join('\n'));
const census = satelliteCatalogueSchema.parse(
  JSON.parse(readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8')),
);
const parameters = JSON.parse(
  readFileSync('data/catalogues/satellite-parameters-2026-11-12.json', 'utf8'),
) as { records: SatelliteParameters[] };
const audit = auditSystem(catalogue.bodies, census, parameters.records);
if (audit.errors.length) throw Error(audit.errors.join('\n'));
const path = 'docs/reports/codex/e5d-system-audit/audit.json';
const content = JSON.stringify(audit, null, 2) + '\n';
if (process.argv.includes('--write')) writeFileSync(path, content);
else if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== content)
  throw Error('System audit changed; regenerate and review dispositions with pnpm system-audit:update');
console.log(
  `system-audit: ${audit.totals.bodies} bodies, ${audit.totals.moons} moons, ${audit.families.length} families; no membership errors; ${audit.orbitalDispositions.length} explicit dispositions`,
);
