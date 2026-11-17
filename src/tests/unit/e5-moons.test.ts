import { readFileSync } from 'node:fs';
import { isRetired } from '../../../scripts/retired-bodies';
import { describe, expect, it } from 'vitest';
import { buildE5Moons, E5_IDS } from '../../../scripts/e5-moons';
import { applyLaterLayers } from '../../../scripts/later-layers';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { J2000_OBLIQUITY } from '@data/ephemeris/referenceFrame';

describe('E5 first satellite family package', () => {
  it('ships precisely four reproducible records without fabricated spin or shape', () => {
    const bodies = buildE5Moons();
    expect(bodies.map((b) => b.id)).toEqual(E5_IDS);
    for (const body of bodies.filter((b) => !isRetired(b.id))) {
      expect(objectRegistry.require(body.id).body).toEqual(applyLaterLayers(body));
      expect(body.physical.rotationPeriodHours).toBeNull();
      expect(body.physical.polarRadiusKm).toBeNull();
      expect(body.orbit!.epochJdTdb).toBe(2451545);
      expect(objectRegistry.featuredMoons(body.parentId!).map((b) => b.id)).toContain(body.id);
    }
  });
  it('keeps every catalogue identity either active or explicitly retired (ADR-0008)', () => {
    const catalogue = JSON.parse(readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8')) as {
      satellites: Array<{ id: string }>;
    };
    const active = objectRegistry.all.filter((b) => b.kind === 'moon');
    expect(active).toHaveLength(27);
    expect(catalogue.satellites).toHaveLength(465);
    for (const entry of catalogue.satellites)
      expect(active.some((a) => a.id === entry.id) || isRetired(entry.id), entry.id).toBe(true);
  });
  it('makes Umbriel follow the observed orbital direction, including the Uranus antipode', () => {
    const source = readFileSync('data/raw-snapshots/e5-moons-2026-10-29/umbriel-horizons-check.txt', 'utf8');
    const values = source.split('$$SOE')[1]!.trim().split('\n')[0]!.split(',').slice(2, 8).map(Number);
    const [x, y, z, vx, vy, vz] = values as [number, number, number, number, number, number];
    const observed = [y * vz - z * vy, z * vx - x * vz, x * vy - y * vx];
    const a = objectRegistry.positionInEcliptic('umbriel', 0).position;
    const b = objectRegistry.positionInEcliptic('umbriel', 0.00001).position;
    const n = [a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x];
    // Observed vectors are ICRF; mean-element result uses J2000 ecliptic.
    const obs = [
      observed[0]!,
      Math.cos(J2000_OBLIQUITY) * observed[1]! + Math.sin(J2000_OBLIQUITY) * observed[2]!,
      -Math.sin(J2000_OBLIQUITY) * observed[1]! + Math.cos(J2000_OBLIQUITY) * observed[2]!,
    ];
    const cosine = n.reduce((sum, v, i) => sum + v * obs[i]!, 0) / Math.hypot(...n) / Math.hypot(...obs);
    expect(cosine).toBeGreaterThan(0.9999);
    expect(n[2]).toBeLessThan(0); // retrograde relative to ecliptic, not positive IAU north
  });
});
