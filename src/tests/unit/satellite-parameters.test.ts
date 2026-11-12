import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  buildSatelliteParameters,
  loadSatelliteParameters,
  PARAMETER_ROOT,
} from '../../../scripts/satellite-parameters';
import type { SatelliteCatalogue } from '../../data/schema/satelliteCatalogue';
const catalogue = JSON.parse(
  readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8'),
) as SatelliteCatalogue;
const elements = readFileSync(`${PARAMETER_ROOT}/elements.html`, 'utf8');
const physical = readFileSync(`${PARAMETER_ROOT}/physical.html`, 'utf8');
const snapshot = loadSatelliteParameters();

describe('E5-C numerical sources without fabricated scene data', () => {
  it('preserves all465 identities,460 orbit-bearing records and both Puck solutions', () => {
    expect(snapshot.records.map((r) => r.id)).toEqual(catalogue.satellites.map((s) => s.id));
    expect(snapshot.records.filter((r) => r.orbits.length)).toHaveLength(460);
    expect(snapshot.records.filter((r) => r.physical)).toHaveLength(46);
    const puck = snapshot.records.find((r) => r.id === 'uranus-iau-15')!;
    expect(puck.orbits.map((o) => [o.model, o.frame, o.epochTdb])).toEqual([
      ['URA182', 'equatorial', '2000-01-01.5'],
      ['URA184', 'Laplace', '2025-01-01.0'],
    ]);
    expect(snapshot.records.find((r) => r.id === 'saturn-s-2009-s1')!.orbits).toEqual([]);
  });
  it('retains upper limits, published uncertainties and missing measurements', () => {
    expect(snapshot.records.find((r) => r.id === 'pluto-iau-4')!.physical!.gmKm3S2).toMatchObject({
      value: 0.0002,
      sigma: null,
      upperLimit: true,
    });
    expect(snapshot.records.find((r) => r.id === 'moon')!.physical!.radiusKm).toMatchObject({
      value: 1737.4,
      sigma: 0.1,
    });
    expect(snapshot.records.find((r) => r.id === 'eris-iau-1')!.physical).toBeNull();
  });
  it('retains signed anomalies and retrograde inclinations without changing conventions', () => {
    const helene = snapshot.crosswalk.find((r) => r.sourceName === 'Helene')!;
    expect(snapshot.records.find((r) => r.id === helene.id)!.orbits[0]!.meanAnomalyDeg).toBe(-64.5);
    expect(snapshot.records.find((r) => r.id === 'jupiter-iau-19')!.orbits[0]).toMatchObject({
      sourceName: 'Magaclite',
      code: '519',
      inclinationDeg: 149.9,
    });
  });
  it('fails closed on ambiguous parent/name, duplicate solutions, corrupted numeric cells and new planes', () => {
    const duplicate = structuredClone(catalogue);
    duplicate.satellites.push(duplicate.satellites[0]!);
    expect(() => buildSatelliteParameters(duplicate, elements, physical)).toThrow(/ambiguous/);
    expect(() => buildSatelliteParameters(catalogue, elements.replace('384400.', 'NaN'), physical)).toThrow(
      /numeric/,
    );
    expect(() =>
      buildSatelliteParameters(catalogue, elements.replace(/ecliptic(?=\s*<\/a>)/, 'unknown'), physical),
    ).toThrow(/reference plane/);
    const row = elements.match(/<tr>\s*<td>0<\/td>[\s\S]*?<\/tr>/)![0];
    expect(() => buildSatelliteParameters(catalogue, elements.replace(row, row + row), physical)).toThrow(
      /Duplicate orbit solution/,
    );
    expect(() =>
      buildSatelliteParameters(catalogue, elements.replace('>Magaclite<', '>Unknown<'), physical),
    ).toThrow(/Unresolved/);
  });
});
