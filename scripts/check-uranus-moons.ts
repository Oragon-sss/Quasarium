import { readFileSync, writeFileSync } from 'node:fs';
import { buildUranusMoons } from './uranus-moons';
for (const b of buildUranusMoons()) {
  const p = `src/data/bodies/${b.id}.json`,
    text = JSON.stringify(b, null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(p, text);
  else if (readFileSync(p, 'utf8').replace(/\r\n/g, '\n') !== text) throw Error(`Uranus body drift ${b.id}`);
}
console.log('Uranus24 new sourced records, selected frames/epochs and historical radii: PASS');
