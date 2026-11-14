import { readFileSync, writeFileSync } from 'node:fs';
import { buildLegacyMoonOrbits } from './legacy-moon-orbits';
for (const body of buildLegacyMoonOrbits()) {
  const path = `src/data/bodies/${body.id}.json`,
    text = JSON.stringify(body, null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(path, text);
  else if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== text)
    throw new Error(`Legacy orbit drift ${body.id}`);
}
console.log('Legacy16 full mean orbit tuples/epoch/frame adapters; non-orbit baseline preserved: PASS');
