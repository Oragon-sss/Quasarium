import { describe, expect, it } from 'vitest';
import { coordinateMapper, PROTOTYPE_IDS, isPrototypeBody } from '@core/scale/CoordinateMapper';
import { objectRegistry } from '@core/engine/ObjectRegistry';

describe('fixed presentation world', () => {
  it('activates eight planets, five dwarfs and twenty-six catalogue moons without inventing data', () => {
    expect(new Set(PROTOTYPE_IDS)).toEqual(new Set(objectRegistry.all.map((b) => b.id)));
    expect(PROTOTYPE_IDS).toHaveLength(40);
    expect(objectRegistry.all).toHaveLength(40);
    expect(isPrototypeBody('jupiter')).toBe(true);
    expect(isPrototypeBody('unknown')).toBe(false);
    expect(() => coordinateMapper.prototypePosition('unknown')).toThrow();
  });
  it('composes every moon with its own parent and keeps its orbit clear of the parent', () => {
    for (const body of objectRegistry.all.filter((b) => b.kind === 'moon')) {
      const near = coordinateMapper.prototypeOrbitRadius(body.id) * (1 - (body.orbit?.eccentricity ?? 0));
      expect(near - coordinateMapper.prototypeRadius(body.id)).toBeGreaterThan(
        coordinateMapper.prototypeVisualRadius(body.parentId!),
      );
      for (const days of [0, 3, 100]) {
        const parent = coordinateMapper.prototypePosition(body.parentId!, days);
        const local = coordinateMapper.prototypeLocalPosition(body.id, days);
        const position = coordinateMapper.prototypePosition(body.id, days);
        for (const axis of ['x', 'y', 'z'] as const)
          expect(position[axis]).toBeCloseTo(parent[axis] + local[axis]);
      }
    }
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
