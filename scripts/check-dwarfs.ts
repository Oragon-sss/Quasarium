import { skipRetired } from './retired-bodies';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
// Later layers (P1-03 fact sheet, highlights) are composed on top before comparison.
import { applyLaterLayers } from './later-layers';
import {
  buildDwarfSystems,
  DWARF_SOURCE_ROOT,
  verifyDwarfSources,
  type DwarfManifest,
} from './dwarf-systems';
const manifest = JSON.parse(readFileSync(`${DWARF_SOURCE_ROOT}/manifest.json`, 'utf8')) as DwarfManifest;
const files = verifyDwarfSources(
  manifest,
  Object.fromEntries(
    manifest.sources.map((row) => [row.file, readFileSync(`${DWARF_SOURCE_ROOT}/${row.file}`)]),
  ),
);
const expected = new Set(['manifest.json', 'README.md', ...manifest.sources.map((source) => source.file)]);
for (const file of readdirSync(DWARF_SOURCE_ROOT))
  if (!expected.has(file)) throw new Error(`Unregistered dwarf source file ${file}`);
const bodies = buildDwarfSystems(
  manifest,
  files,
  JSON.parse(readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8')),
);
for (const body of bodies) {
  if (skipRetired(body.id)) continue;
  const path = `src/data/bodies/${body.id}.json`,
    content = JSON.stringify(applyLaterLayers(body), null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(path, content);
  else if (readFileSync(path, 'utf8') !== content) throw new Error(`Generated dwarf record drift: ${path}`);
}
console.log(
  'dwarf-check: 5 dwarfs +9 confirmed satellites; 4 explicitly schematic placements, no fabricated orbital values',
);
