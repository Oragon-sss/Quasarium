import { describe, expect, it } from 'vitest';
import { coordinateMapper, PROTOTYPE_IDS, isPrototypeBody } from '@core/scale/CoordinateMapper';
import { objectRegistry } from '@core/engine/ObjectRegistry';

describe('fixed presentation world', () => {
  it('exposes exactly three active bodies without deleting the full catalogue', () => {
    expect(PROTOTYPE_IDS).toEqual(['sun', 'earth', 'moon']);
    expect(objectRegistry.all).toHaveLength(26);
    expect(isPrototypeBody('jupiter')).toBe(false);
    expect(() => coordinateMapper.prototypePosition('jupiter')).toThrow();
  });
  it('composes the Moon position from Earth plus the local scientific orbit', () => {
    for (const days of [0, 1, 27, 200]) {
      const earth = coordinateMapper.prototypePosition('earth', days);
      const local = coordinateMapper.prototypeLocalPosition('moon', days);
      const moon = coordinateMapper.prototypePosition('moon', days);
      for (const axis of ['x', 'y', 'z'] as const) expect(moon[axis]).toBeCloseTo(earth[axis] + local[axis]);
    }
  });
  it('keeps fixed radii and the sourced Moon/Earth size ratio', () => {
    expect(coordinateMapper.prototypeRadius('sun')).toBe(6);
    expect(coordinateMapper.prototypeRadius('earth')).toBe(1);
    expect(coordinateMapper.prototypeRadius('moon')).toBeCloseTo(
      objectRegistry.require('moon').body.physical.radiusKm! /
        objectRegistry.require('earth').body.physical.radiusKm!,
    );
  });
  it('frames every fixed body in the initial overview bound', () => {
    const { centre, radius } = coordinateMapper.prototypeOverview();
    for (const id of PROTOTYPE_IDS) {
      const p = coordinateMapper.prototypePosition(id);
      expect(
        Math.hypot(p.x - centre.x, p.y - centre.y, p.z - centre.z) + coordinateMapper.prototypeRadius(id),
      ).toBeLessThanOrEqual(radius + 1e-9);
    }
  });
});
