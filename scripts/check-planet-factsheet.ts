import { readFileSync, writeFileSync } from 'node:fs';
import { celestialBodySchema } from '../src/data/schema/celestialBody';
import { checkMoonAtmosphereEvidence } from './planet-factsheet';
import { verifyHighlightSources } from './body-highlights';
import { applyLaterLayers, LATER_LAYER_IDS } from './later-layers';

checkMoonAtmosphereEvidence();
verifyHighlightSources();
let changed = 0;
for (const id of LATER_LAYER_IDS) {
  const path = `src/data/bodies/${id}.json`;
  const live = celestialBodySchema.parse(JSON.parse(readFileSync(path, 'utf8')));
  const text = JSON.stringify(applyLaterLayers(live), null, 2) + '\n';
  if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') === text) continue;
  if (!process.argv.includes('--write')) throw Error('P1-03 layer not applied: ' + id);
  writeFileSync(path, text);
  changed++;
}
console.log(
  `P1-03 fact sheet + highlights: ${LATER_LAYER_IDS.length} bodies, ${changed} written; sources pinned, existing values preserved: PASS`,
);
