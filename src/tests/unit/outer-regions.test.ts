import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REGIONS } from '@data/regionFacts';
import { KUIPER_REGION } from '@data/structures';
import { AU_KM, createMainBelt } from '@core/scale/mainBelt';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { createKuiperBelt, kuiperExtent } from '@core/scale/outerRegions';

const ROOT = 'data/raw-snapshots/p1-03-nasa-science-2026-11-17';
const text = (file: string) => readFileSync(`${ROOT}/${file}`, 'utf8').replace(/\s+/g, ' ');

describe('Kuiper Belt layer', () => {
  it('pins every fact and bound to the stored NASA text', () => {
    expect(REGIONS.map((region) => region.id)).toEqual(['kuiper']);
    for (const region of REGIONS)
      for (const fact of region.facts) expect(text(fact.snapshot), region.id).toContain(fact.evidence);
    expect(text('kuiper-belt.txt')).toContain('at about 30 AU from the Sun');
    expect(text('kuiper-belt.txt')).toContain('ends around 50 AU from the Sun');
    expect([KUIPER_REGION.innerAU, KUIPER_REGION.outerAU]).toEqual([30, 50]);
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
    expect(kuiperExtent()).toBeGreaterThan(hi);
  });

  it('gives both belts finite positive display sizes so particles grow on approach', () => {
    for (const { sizes } of [createKuiperBelt(), createMainBelt()]) {
      expect(sizes.every((s) => Number.isFinite(s) && s > 0 && s < 1)).toBe(true);
      // Mostly small with a few larger particles.
      const sorted = [...sizes].sort((a, b) => a - b);
      expect(sorted[Math.floor(sorted.length / 2)]!).toBeLessThan(sorted[sorted.length - 1]! / 2);
    }
  });
});
