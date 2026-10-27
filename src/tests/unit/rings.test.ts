import { describe, it, expect } from 'vitest';
import { Vector3 } from 'three';
import { planetOccludesRing, ringRayRadius, ringModels, ringNormal, ringMatrix } from '@visual/bodies/rings';
import { ringLayouts, ringBands } from '@core/scale/ringLayout';

describe('geometric ring lighting in planet-radius units', () => {
  it('blocks only sunlight travelling through the planet ahead of a ring point', () => {
    expect(planetOccludesRing(new Vector3(-2, 0, 0), new Vector3(1, 0, 0))).toBe(true);
    expect(planetOccludesRing(new Vector3(2, 0, 0), new Vector3(1, 0, 0))).toBe(false);
    expect(planetOccludesRing(new Vector3(-2, 1.1, 0), new Vector3(1, 0, 0))).toBe(false);
  });
  it('normalizes sunlight without mutating frame-loop vectors', () => {
    const sun = new Vector3(10, 0, 0),
      point = new Vector3(-2, 0, 0);
    expect(planetOccludesRing(point, sun)).toBe(true);
    expect(sun.x).toBe(10);
    expect(point.x).toBe(-2);
  });
  it('finds a ring intersection ahead of the surface, not behind it', () => {
    const normal = new Vector3(0, 1, 0);
    const point = new Vector3(0, -1, 0);
    expect(ringRayRadius(point, new Vector3(2, 1, 0), normal)).toBeCloseTo(2);
    expect(ringRayRadius(point, new Vector3(2, -1, 0), normal)).toBeNull();
  });
  it('handles parallel and nearly parallel rays without infinite shadows', () => {
    const normal = new Vector3(0, 1, 0);
    expect(ringRayRadius(new Vector3(0, -1, 0), new Vector3(1, 0, 0), normal)).toBeNull();
    expect(ringRayRadius(new Vector3(0, -1, 0), new Vector3(1, 0.000001, 0), normal)).toBeNull();
  });
  it('uses the same tilted plane for both shadow receivers', () => {
    const point = new Vector3(2, 0, 0).applyMatrix3(ringMatrix);
    expect(point.dot(ringNormal)).toBeCloseTo(0);
    expect(ringNormal.length()).toBeCloseTo(1);
  });
  it('keeps separate artistic profiles safely outside the planet and inside the camera envelope', () => {
    expect(ringModels.saturn.style).not.toBe(ringModels.uranus.style);
    for (const [id, model] of Object.entries(ringModels)) {
      expect(model.inner).toBeGreaterThan(1);
      expect(model.outer).toBeGreaterThan(model.inner);
      expect(model.outer).toBeLessThan(ringLayouts[id as keyof typeof ringLayouts].extent);
    }
    expect(ringBands('neptune')[3]![1]).toBe(0); // Unpublished Arago width is not fabricated.
  });
});
