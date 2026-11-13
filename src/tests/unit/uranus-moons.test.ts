import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildUranusMoons, URANUS_ROOT } from '../../../scripts/uranus-moons';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { J2000_OBLIQUITY } from '@data/ephemeris/referenceFrame';
describe('Uranus satellite package', () => {
  it('ships24 exact records,29 family members,10 historical radii and14 explicit unknowns', () => {
    const b = buildUranusMoons();
    expect(b).toHaveLength(24);
    expect(objectRegistry.featuredMoons('uranus')).toHaveLength(29);
    expect(b.filter((x) => x.physical.radiusKm === null)).toHaveLength(14);
    for (const x of b) {
      expect(objectRegistry.require(x.id).body).toEqual(x);
      expect(x.physical.massKg).toBeNull();
      expect(x.physical.rotationPeriodHours).toBeNull();
    }
    expect(b.find((x) => x.id === 'uranus-iau-15')!.physical.radiusKm).toBe(77);
    expect(b.filter((x) => x.orbit!.epochJdTdb === 2460676.5)).toHaveLength(14);
    expect(b.filter((x) => x.orbit!.epochJdTdb === 2458849.5)).toHaveLength(10);
    expect(b.find((x) => x.id === 'uranus-iau-23')!.orbit!.inclinationDeg).toBeLessThan(90);
  });
  it('uses published inner oriented poles without a second antipode; independent Horizons check', () => {
    for (const [id, file] of [
      ['uranus-iau-6', '706-2025.txt'],
      ['uranus-iau-15', '715-2025.txt'],
    ]) {
      const t = readFileSync(`${URANUS_ROOT}/${file}`, 'utf8');
      expect(t).toContain('Center body name: Uranus (799)');
      const v = t.split('$$SOE')[1]!.trim().split('\n')[0]!.split(',').slice(2, 8).map(Number);
      const cross = (a: number[], b: number[]) => [
        a[1]! * b[2]! - a[2]! * b[1]!,
        a[2]! * b[0]! - a[0]! * b[2]!,
        a[0]! * b[1]! - a[1]! * b[0]!,
      ];
      const n = cross(v.slice(0, 3), v.slice(3));
      const o = [
        n[0]!,
        Math.cos(J2000_OBLIQUITY) * n[1]! + Math.sin(J2000_OBLIQUITY) * n[2]!,
        -Math.sin(J2000_OBLIQUITY) * n[1]! + Math.cos(J2000_OBLIQUITY) * n[2]!,
      ];
      const p = objectRegistry.positionInEcliptic(id!, 9131.5).position,
        q = objectRegistry.positionInEcliptic(id!, 9131.50001).position;
      const a = cross([p.x, p.y, p.z], [q.x, q.y, q.z]);
      expect(a.reduce((s, x, i) => s + x * o[i]!, 0) / Math.hypot(...a) / Math.hypot(...o)).toBeGreaterThan(
        0.99999,
      );
    }
  });
});
