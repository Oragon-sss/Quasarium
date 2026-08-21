import { describe, expect, it } from 'vitest';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { coordinateMapper } from '@core/scale/CoordinateMapper';

/**
 * Layout sanity for the solar-system view.
 *
 * These are not aesthetic judgements — they are the geometric conditions under
 * which the view is readable at all, and they broke silently once already.
 */
describe('solar system layout', () => {
  const sunRadius = coordinateMapper.toSceneRadius(objectRegistry.root.physical.radiusKm!, 'SOLAR_SYSTEM');

  it('keeps every orbit outside the drawn Sun', () => {
    // Mercury inside the star is the failure mode this guards against.
    for (const planet of objectRegistry.planets) {
      const orbit = coordinateMapper.toSceneDistance(planet.orbit!.semiMajorAxisKm!, 'SOLAR_SYSTEM');
      expect(orbit, planet.id).toBeGreaterThan(sunRadius * 1.3);
    }
  });

  it('keeps neighbouring orbits far enough apart to tell apart', () => {
    const planets = objectRegistry.planets;
    for (let i = 1; i < planets.length; i += 1) {
      const inner = coordinateMapper.toSceneDistance(planets[i - 1]!.orbit!.semiMajorAxisKm!, 'SOLAR_SYSTEM');
      const outer = coordinateMapper.toSceneDistance(planets[i]!.orbit!.semiMajorAxisKm!, 'SOLAR_SYSTEM');
      const bigger = Math.max(
        coordinateMapper.toSceneRadius(planets[i - 1]!.physical.radiusKm!, 'SOLAR_SYSTEM'),
        coordinateMapper.toSceneRadius(planets[i]!.physical.radiusKm!, 'SOLAR_SYSTEM'),
      );

      expect(outer - inner, `${planets[i - 1]!.id} to ${planets[i]!.id}`).toBeGreaterThan(bigger * 1.5);
    }
  });

  it('lists the planets outward from the Sun', () => {
    expect(objectRegistry.planets.map((p) => p.id)).toEqual([
      'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune',
    ]);
  });

});
