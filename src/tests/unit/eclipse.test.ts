import { describe, expect, it } from 'vitest';
import {
  eclipseConstants,
  eclipseState,
  moonDirection,
  umbraLengthEr,
  visibleFraction,
  nodeForShadowLatitude,
  earthTiltDeg,
  EXAMPLE_LATITUDE_DEG,
} from '@core/eclipse/eclipseGeometry';

describe('solar eclipse geometry (real scale)', () => {
  it('uses the atlas values for sizes, distance, eccentricity and tilt', () => {
    const c = eclipseConstants();
    expect(c.inclinationDeg).toBeCloseTo(5.16, 2);
    expect(c.eccentricity).toBeCloseTo(0.0554, 4);
    // The famous coincidence: the Sun is ~400 times larger and ~390 times farther.
    expect(c.sunKm / c.moonKm).toBeGreaterThan(390);
    expect(c.sunKm / c.moonKm).toBeLessThan(410);
  });

  it('computes disc coverage correctly', () => {
    expect(visibleFraction(1, 1, 3)).toBe(1);
    expect(visibleFraction(1, 1.1, 0)).toBe(0);
    expect(visibleFraction(1, 0.9, 0)).toBeCloseTo(1 - 0.81, 6);
    const half = visibleFraction(1, 1, 1);
    expect(half).toBeGreaterThan(0.5);
    expect(half).toBeLessThan(0.75);
  });

  it('gives a total eclipse at new moon on the node with the Moon near perigee', () => {
    const s = eclipseState({ moonDeg: 180, nodeDeg: 180, distance: 'perigee' });
    expect(s.kind).toBe('total');
    expect(s.visible).toBe(0);
    // The umbra is a small spot, the penumbra covers a large part of Earth.
    expect(s.umbraRadiusAtEarth).toBeLessThan(0.1);
    expect(s.penumbraRadiusAtEarth).toBeGreaterThan(0.4);
  });

  it('gives an annular eclipse when the Moon is far (apogee)', () => {
    const s = eclipseState({ moonDeg: 180, nodeDeg: 180, distance: 'apogee' });
    expect(s.kind).toBe('annular');
    expect(s.visible).toBeGreaterThan(0);
    expect(umbraLengthEr(s)).toBeLessThan(s.moonDistanceEr - 1);
  });

  it('has no eclipse at new moon when the node line is across the Sun direction', () => {
    const s = eclipseState({ moonDeg: 180, nodeDeg: 90, distance: 'mean' });
    expect(s.kind).toBe('none');
    // The Moon passes about five of its distances' degrees above or below the Sun.
    expect(Math.abs(moonDirection(180, 90).y)).toBeGreaterThan(0.08);
  });

  it('has no solar eclipse at full moon', () => {
    expect(eclipseState({ moonDeg: 0, nodeDeg: 180, distance: 'perigee' }).kind).toBe('none');
  });

  it('shows a partial eclipse slightly off the node', () => {
    const kinds = [179.4, 179.2, 179, 178.8, 178.6].map(
      (deg) => eclipseState({ moonDeg: deg, nodeDeg: 180, distance: 'mean' }).kind,
    );
    expect(kinds).toContain('partial');
  });

  it('places the example eclipse over Russia (about 56° N on the tilted summer Earth)', () => {
    for (const distance of ['perigee', 'apogee'] as const) {
      const node = nodeForShadowLatitude(EXAMPLE_LATITUDE_DEG, distance);
      const s = eclipseState({ moonDeg: 180, nodeDeg: node, distance });
      expect(s.kind === 'total' || s.kind === 'annular').toBe(true);
      // Observer latitude in the ecliptic frame plus the tilt gives the geographic latitude.
      const latitude = (Math.asin(s.observer.y) * 180) / Math.PI + earthTiltDeg();
      expect(latitude).toBeGreaterThan(50);
      expect(latitude).toBeLessThan(62);
    }
  });
});
