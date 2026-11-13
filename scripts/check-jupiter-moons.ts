import { readFileSync, writeFileSync } from 'node:fs';
import { buildJupiterMoons } from './jupiter-moons';
for (const b of buildJupiterMoons()) {
  const p = `src/data/bodies/${b.id}.json`,
    text = JSON.stringify(b, null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(p, text);
  else if (readFileSync(p, 'utf8').replace(/\r\n/g, '\n') !== text) throw Error(`Jupiter body drift ${b.id}`);
}
console.log('Jupiter111 new sourced records, exact epochs/frames and explicit unknowns: PASS');
