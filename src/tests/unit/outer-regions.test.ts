import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REGIONS } from '@data/regionFacts';
import { HELIOSPHERE, KUIPER_REGION, OORT_REGION } from '@data/structures';
import { AU_KM } from '@core/scale/mainBelt';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { createKuiperBelt, createOortCloud, heliosphereRadius } from '@core/scale/outerRegions';

const ROOT = 'data/raw-snapshots/p1-03-nasa-science-2026-11-17';
const text = (file: string) => readFileSync(`${ROOT}/${file}`, 'utf8').replace(/\s+/g, ' ');

describe('outer regions (Kuiper Belt, heliosphere, Oort Cloud)', () => {
  it('pins every region fact and bound to the stored NASA text', () => {
    for (const region of REGIONS)
      for (const fact of region.facts) expect(text(fact.snapshot), region.id).toContain(fact.evidence);
    expect(text('kuiper-belt.txt')).toContain('at about 30 AU from the Sun');
    expect(text('kuiper-belt.txt')).toContain('ends around 50 AU from the Sun');
    expect(text('oort-cloud.txt')).toContain('between 5,000 and 100,000 astronomical units');
    expect(text('voyager-2.txt')).toContain('116.167 AU');
    expect([KUIPER_REGION.innerAU, KUIPER_REGION.outerAU, OORT_REGION.innerAU, OORT_REGION.outerAU]).toEqual([
      30, 50, 5000, 100000,
    ]);
    expect(HELIOSPHERE.schematicRadiusAU).toBeGreaterThan(HELIOSPHERE.voyager2DistanceAU);
  });

  it('keeps the Kuiper sample inside 30–50 AU with the planets’ compression', () => {
    const belt = createKuiperBelt();
    const lo = coordinateMapper.prototypeHeliocentricDistance(30 * AU_KM);
    const hi = coordinateMapper.prototypeHeliocentricDistance(50 * AU_KM);
    for (let i = 0; i < belt.axes.length; i++) {
      expect(belt.axes[i]).toBeGreaterThanOrEqual(30);
      expect(belt.axes[i]).toBeLessThanOrEqual(50);
      const r = Math.hypot(belt.positions[i * 3]!, belt.positions[i * 3 + 1]!, belt.positions[i * 3 + 2]!);
      expect(r).toBeGreaterThanOrEqual(lo - 1e-3);
      expect(r).toBeLessThanOrEqual(hi + 1e-3);
    }
    expect(createKuiperBelt()).toEqual(belt);
  });

  it('draws the Oort Cloud as a schematic shell outside the heliosphere, never to scale', () => {
    const cloud = createOortCloud();
    expect(cloud.inner).toBeGreaterThan(heliosphereRadius());
    // The true inner edge (5 000 AU) would sit far beyond the schematic outer edge.
    expect(coordinateMapper.prototypeHeliocentricDistance(OORT_REGION.innerAU * AU_KM)).toBeGreaterThan(
      cloud.outer,
    );
    expect(() => createOortCloud(0)).toThrow(RangeError);
  });
});
