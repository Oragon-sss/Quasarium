import { readFileSync, writeFileSync } from 'node:fs';
import { loadSatelliteParameters } from './satellite-parameters';
const data = loadSatelliteParameters();
const path = 'data/catalogues/satellite-parameters-2026-11-12.json';
const text = JSON.stringify(data, null, 2) + '\n';
if (process.argv.includes('--write')) writeFileSync(path, text);
else if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== text)
  throw new Error('Satellite parameter catalogue drift');
console.log(
  `Satellite parameters: ${data.records.length} identities, ${data.records.filter((r) => r.orbits.length).length} with mean orbits (${data.records.reduce((n, r) => n + r.orbits.length, 0)} solutions), ${data.records.filter((r) => r.physical).length} physical rows; source SHA and crosswalk verified offline`,
);
