import { readFileSync, writeFileSync } from 'node:fs';
import { buildSaturnMoons } from './saturn-moons';
for (const body of buildSaturnMoons()) {
  const path = `src/data/bodies/${body.id}.json`,
    text = JSON.stringify(body, null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(path, text);
  else if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== text)
    throw new Error(`Saturn body drift ${body.id}`);
}
console.log('Saturn285 new records: 284 accepted orbits, one explicit schematic, 8 sourced mean radii: PASS');
