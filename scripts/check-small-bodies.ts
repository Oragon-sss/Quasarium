import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import {
  SMALL_SOURCE_ROOT,
  verifySmallSources,
  buildSmallBodies,
  buildSmallSamples,
  type SmallManifest,
} from './small-bodies';
const manifest = JSON.parse(readFileSync(`${SMALL_SOURCE_ROOT}/manifest.json`, 'utf8')) as SmallManifest;
const files = verifySmallSources(
  manifest,
  Object.fromEntries(manifest.sources.map((s) => [s.file, readFileSync(`${SMALL_SOURCE_ROOT}/${s.file}`)])),
);
const registered = new Set(['manifest.json', 'README.md', ...manifest.sources.map((s) => s.file)]);
for (const file of readdirSync(SMALL_SOURCE_ROOT))
  if (!registered.has(file)) throw new Error(`Unregistered small-body source ${file}`);
const generated: Array<[string, unknown]> = buildSmallBodies(manifest, files).map((b) => [
  `src/data/bodies/${b.id}.json`,
  b,
]);
generated.push(['src/data/smallBodySamples.json', buildSmallSamples(manifest, files)]);
for (const [path, data] of generated) {
  const content = JSON.stringify(data, null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(path, content);
  else if (readFileSync(path, 'utf8').replace(/\r\n/gu, '\n') !== content)
    throw new Error(`Small-body generation drift ${path}`);
}
console.log(
  'small-body-check: 7 sourced representatives; 3 bounded real-orbit subsets; source counts are not a complete rendered catalogue',
);
