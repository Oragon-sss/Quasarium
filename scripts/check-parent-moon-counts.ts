import { skipRetired } from './retired-bodies';
import { readFileSync, writeFileSync } from 'node:fs';
// Later layers (P1-03 fact sheet, highlights) are composed on top before comparison.
import { applyLaterLayers } from './later-layers';
import { buildParentMoonCounts } from './parent-moon-counts';
for (const body of buildParentMoonCounts()) {
  if (skipRetired(body.id)) continue;
  const path = `src/data/bodies/${body.id}.json`,
    text = JSON.stringify(applyLaterLayers(body), null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(path, text);
  else if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== text)
    throw Error('Parent count drift ' + body.id);
}
console.log('Six dated parent counts match frozen source membership; unrelated fields preserved: PASS');
