import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildJupiterMoons, JUPITER_ROOT } from '../../../scripts/jupiter-moons';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { J2000_OBLIQUITY } from '@data/ephemeris/referenceFrame';
import { detailedSatelliteIds, JUPITER_SURFACE_BUDGET } from '@core/scale/satelliteRepresentation';

describe('Jupiter satellite package', () => {
  it('activates exact111 records with five JPL means,106 unknown radii and no invented spin/mass', () => {
    const b = buildJupiterMoons();
    expect(b).toHaveLength(111);
    expect(objectRegistry.featuredMoons('jupiter')).toHaveLength(115);
    expect(b.filter((x) => x.physical.radiusKm === null)).toHaveLength(106);
    expect(b.filter((x) => x.orbit!.framePoleRaDeg === 268.1)).toHaveLength(4);
    for (const x of b) {
      expect(objectRegistry.require(x.id).body).toEqual(x);
      expect(x.orbit!.epochJdTdb).toBe(2451545);
      expect(x.physical.massKg).toBeNull();
      expect(x.physical.rotationPeriodHours).toBeNull();
    }
    expect(b.find((x) => x.id === 'jupiter-iau-5')!.physical.radiusKm).toBe(83.5);
  });
  it('retains independent Horizons normal direction, including prograde and retrograde irregulars', () => {
    const cross = (a: number[], b: number[]) => [
      a[1]! * b[2]! - a[2]! * b[1]!,
      a[2]! * b[0]! - a[0]! * b[2]!,
      a[0]! * b[1]! - a[1]! * b[0]!,
    ];
    // Mean versus osculating directions differ up to8.22deg here. These bounded
    // sign/frame checks do not qualify positions, phases or a current ephemeris.
    for (const [id, code, tolerance, sign] of [
      ['jupiter-iau-5', '505', 0.99999, 1],
      ['jupiter-iau-6', '506', 0.999, 1],
      ['jupiter-iau-8', '508', 0.98, -1],
    ] as const) {
      const t = readFileSync(`${JUPITER_ROOT}/${code}.txt`, 'utf8');
      expect(t).toContain('Center body name: Jupiter (599)');
      expect(t).toMatch(new RegExp(`Target body name:.*\\(${code}\\)`));
      const v = t.split('$$SOE')[1]!.trim().split('\n')[0]!.split(',').slice(2, 8).map(Number);
      const n = cross(v.slice(0, 3), v.slice(3));
      const o = [
        n[0]!,
        Math.cos(J2000_OBLIQUITY) * n[1]! + Math.sin(J2000_OBLIQUITY) * n[2]!,
        -Math.sin(J2000_OBLIQUITY) * n[1]! + Math.cos(J2000_OBLIQUITY) * n[2]!,
      ];
      const p = objectRegistry.positionInEcliptic(id, 0).position,
        q = objectRegistry.positionInEcliptic(id, 0.00001).position;
      const a = cross([p.x, p.y, p.z], [q.x, q.y, q.z]);
      expect(
        a.reduce((sum, x, i) => sum + x * o[i]!, 0) / Math.hypot(...a) / Math.hypot(...o),
      ).toBeGreaterThan(tolerance);
      expect(Math.sign(a[2]!)).toBe(sign);
      expect(Math.sign(o[2]!)).toBe(sign);
    }
  });
  it('bounds detailed surfaces, always keeps selection, and ignores offscreen/subpixel candidates', () => {
    const candidates = Array.from({ length: 115 }, (_, i) => ({
      id: `m${i}`,
      diameter: i + 1,
      inView: true,
    }));
    const selected = detailedSatelliteIds(candidates, 'm0');
    expect(selected.size).toBe(JUPITER_SURFACE_BUDGET);
    expect(selected.has('m0')).toBe(true);
    expect(selected.has('m114')).toBe(true);
    expect(
      detailedSatelliteIds(
        [
          { id: 'small', diameter: 2, inView: true },
          { id: 'off', diameter: 100, inView: false },
        ],
        null,
      ).size,
    ).toBe(0);
  });
});
