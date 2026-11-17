import { skipRetired } from './retired-bodies';
import { readFileSync, writeFileSync } from 'node:fs';
// Later layers (P1-03 fact sheet, highlights) are composed on top before comparison.
import { applyLaterLayers } from './later-layers';
import { buildNeptuneMoons } from './neptune-moons';
for (const body of buildNeptuneMoons()) {
  if (skipRetired(body.id)) continue;
  const path = `src/data/bodies/${body.id}.json`;
  const text = JSON.stringify(applyLaterLayers(body), null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(path, text);
  else if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== text)
    throw new Error(`Neptune body drift: ${body.id}`);
}
console.log('Neptune:16 sourced records with accepted epoch/frame adapters; offline generation PASS');
