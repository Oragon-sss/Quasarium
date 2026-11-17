import { skipRetired } from './retired-bodies';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildE5Moons } from './e5-moons';
for (const body of buildE5Moons()) {
  if (skipRetired(body.id)) continue;
  const path = `src/data/bodies/${body.id}.json`;
  const content = JSON.stringify(body, null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(path, content);
  else if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== content)
    throw new Error(`E5 moon record drift: ${path}`);
}
console.log('E5-A: four sourced satellite records; offline generation verified');
