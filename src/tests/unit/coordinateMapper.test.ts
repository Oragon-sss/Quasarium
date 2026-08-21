import { describe, expect, it } from 'vitest';
import { CoordinateMapper, coordinateMapper, LEVEL_CONFIGS } from '@core/scale/CoordinateMapper';
import type { ScaleLevel } from '@core/scale/scaleLevel';

const LEVELS: ScaleLevel[] = ['SOLAR_SYSTEM', 'PLANET_SYSTEM', 'BODY_DETAIL'];

describe('distance mapping', () => {
  it('round-trips a distance through the scene and back', () => {
    for (const level of LEVELS) {
      for (const km of [1e5, 1e6, 1e8, 1e9]) {
        const scene = coordinateMapper.toSceneDistance(km, level);
        expect(coordinateMapper.toScientificDistance(scene, level) / km, level).toBeCloseTo(1, 6);
      }
    }
  });

  it('keeps the order of distances', () => {
    // Compression is allowed to change how far things look. It is never allowed
    // to reorder them: Neptune must stay beyond Saturn.
    const distances = [5.8e7, 1.5e8, 7.8e8, 4.5e9];
    const scene = distances.map((km) => coordinateMapper.toSceneDistance(km, 'SOLAR_SYSTEM'));

    for (let i = 1; i < scene.length; i += 1) {
      expect(scene[i]).toBeGreaterThan(scene[i - 1]!);
    }
  });

  it('maps the reference distance onto the target extent', () => {
    for (const level of LEVELS) {
      const config = LEVEL_CONFIGS[level];
      expect(coordinateMapper.toSceneDistance(config.referenceDistanceKm, level)).toBeCloseTo(
        config.targetExtent,
        6,
      );
    }
  });

  it('pulls distant objects in more than near ones', () => {
    // The whole point of the power law: without it Mercury and Neptune cannot
    // share a frame.
    const near = coordinateMapper.toSceneDistance(5.8e7, 'SOLAR_SYSTEM');
    const far = coordinateMapper.toSceneDistance(4.5e9, 'SOLAR_SYSTEM');

    const trueRatio = 4.5e9 / 5.8e7;
    const sceneRatio = far / near;

    expect(sceneRatio).toBeLessThan(trueRatio);
    expect(sceneRatio).toBeGreaterThan(1);
  });

  it('treats zero distance as the origin', () => {
    expect(coordinateMapper.toSceneDistance(0, 'SOLAR_SYSTEM')).toBe(0);
    expect(coordinateMapper.toScientificDistance(0, 'SOLAR_SYSTEM')).toBe(0);
  });

  it('rejects a negative distance', () => {
    expect(() => coordinateMapper.toSceneDistance(-1, 'SOLAR_SYSTEM')).toThrow(RangeError);
  });
});

describe('position mapping', () => {
  it('preserves direction exactly while compressing magnitude', () => {
    // A body's bearing from the Sun is always true even when its distance is not.
    const position = { x: 3e8, y: 4e8, z: 0 };
    const scene = coordinateMapper.toScene(position, 'SOLAR_SYSTEM');

    const originalRatio = position.x / position.y;
    const sceneRatio = scene.x / scene.y;
    expect(sceneRatio).toBeCloseTo(originalRatio, 10);
    expect(scene.z).toBe(0);
  });

  it('round-trips a position', () => {
    const position = { x: 1.2e8, y: -3e7, z: 5e6 };
    const back = coordinateMapper.toScientific(coordinateMapper.toScene(position, 'SOLAR_SYSTEM'), 'SOLAR_SYSTEM');

    expect(back.x / position.x).toBeCloseTo(1, 6);
    expect(back.y / position.y).toBeCloseTo(1, 6);
    expect(back.z / position.z).toBeCloseTo(1, 6);
  });

  it('leaves the origin at the origin', () => {
    expect(coordinateMapper.toScene({ x: 0, y: 0, z: 0 }, 'PLANET_SYSTEM')).toEqual({ x: 0, y: 0, z: 0 });
  });
});

describe('radius mapping', () => {
  it('keeps the order of radii', () => {
    const radii = [11, 1737, 6371, 69911, 696000];
    const scene = radii.map((km) => coordinateMapper.toSceneRadius(km, 'SOLAR_SYSTEM'));

    for (let i = 1; i < scene.length; i += 1) {
      expect(scene[i]).toBeGreaterThanOrEqual(scene[i - 1]!);
    }
  });

  it('never draws anything below the minimum visible radius', () => {
    for (const level of LEVELS) {
      // Deimos, 6 km across, would otherwise be invisible and unclickable.
      expect(coordinateMapper.toSceneRadius(6.2, level)).toBeGreaterThanOrEqual(
        LEVEL_CONFIGS[level].minSceneRadius,
      );
    }
  });

  it('exaggerates small bodies relative to large ones', () => {
    const sun = coordinateMapper.toSceneRadius(696000, 'SOLAR_SYSTEM');
    const earth = coordinateMapper.toSceneRadius(6371, 'SOLAR_SYSTEM');

    const trueRatio = 696000 / 6371;
    expect(sun / earth).toBeLessThan(trueRatio);
  });

  it('rejects a non-positive radius', () => {
    expect(() => coordinateMapper.toSceneRadius(0, 'SOLAR_SYSTEM')).toThrow(RangeError);
    expect(() => coordinateMapper.toSceneRadius(-5, 'SOLAR_SYSTEM')).toThrow(RangeError);
  });
});

describe('honesty about distortion', () => {
  it('admits that the system views are not to scale', () => {
    expect(coordinateMapper.getDistortion('SOLAR_SYSTEM').isDistorted).toBe(true);
    expect(coordinateMapper.getDistortion('PLANET_SYSTEM').isDistorted).toBe(true);
  });

  it('reports the detail view as undistorted, because one body cannot be out of scale', () => {
    const distortion = coordinateMapper.getDistortion('BODY_DETAIL');
    expect(distortion.isDistorted).toBe(false);
    expect(distortion.isSingleBody).toBe(true);
    expect(distortion.description).toContain('одно тело');
  });

  it('draws every body at the same size in the detail view', () => {
    // Deimos is 6 km across and Ganymede 2631; at 1:1 the camera would have to
    // travel outside the far plane to frame the larger one.
    for (const radiusKm of [6.2, 1737.4, 2631.2]) {
      expect(coordinateMapper.toSceneRadius(radiusKm, 'BODY_DETAIL')).toBe(1);
    }
  });

  it('always produces a description the interface can show', () => {
    for (const level of LEVELS) {
      expect(coordinateMapper.getDistortion(level).description.length).toBeGreaterThan(20);
    }
  });

  it('reports numbers that match the configuration', () => {
    const distortion = coordinateMapper.getDistortion('SOLAR_SYSTEM');
    expect(distortion.distanceExponent).toBe(LEVEL_CONFIGS.SOLAR_SYSTEM.distanceExponent);
    expect(distortion.sizeFactorAtReference).toBeGreaterThan(1);
  });
});

describe('configurability', () => {
  it('honours a custom configuration, so the numbers are not baked in', () => {
    const identity = new CoordinateMapper({
      SOLAR_SYSTEM: {
        distanceExponent: 1,
        radiusExponent: 1,
        targetExtent: 1,
        referenceDistanceKm: 1,
        referenceRadiusKm: 1,
        referenceRadiusScene: 1,
        minSceneRadius: 0,
      },
      PLANET_SYSTEM: LEVEL_CONFIGS.PLANET_SYSTEM,
      BODY_DETAIL: LEVEL_CONFIGS.BODY_DETAIL,
    });

    expect(identity.toSceneDistance(42, 'SOLAR_SYSTEM')).toBeCloseTo(42, 10);
    expect(identity.getDistortion('SOLAR_SYSTEM').isDistorted).toBe(false);
  });
});
