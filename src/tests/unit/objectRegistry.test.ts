import { describe, expect, it } from 'vitest';
import { ObjectRegistry, objectRegistry } from '@core/engine/ObjectRegistry';

describe('registry structure', () => {
  it('loads the whole shipped catalogue', () => {
    expect(objectRegistry.all).toHaveLength(486);
  });

  it('finds the Sun at the root', () => {
    expect(objectRegistry.root.id).toBe('sun');
  });

  it('lists eight planets orbiting the root', () => {
    expect(objectRegistry.planets).toHaveLength(8);
  });

  it('builds a path from the root down to each body', () => {
    expect(objectRegistry.require('sun').path).toEqual([]);
    expect(objectRegistry.require('jupiter').path).toEqual(['jupiter']);
    expect(objectRegistry.require('europa').path).toEqual(['jupiter', 'europa']);
    expect(objectRegistry.require('moon').path).toEqual(['earth', 'moon']);
  });

  it('knows a body it has never heard of is missing', () => {
    expect(objectRegistry.has('nonexistent-body')).toBe(false);
    expect(objectRegistry.get('nonexistent-body')).toBeUndefined();
    expect(() => objectRegistry.require('nonexistent-body')).toThrow();
  });

  it('returns the featured moons in catalogue order', () => {
    const moons = objectRegistry.featuredMoons('jupiter').map((moon) => moon.id);
    expect(moons).toHaveLength(115);
    expect(moons.slice(0, 4)).toEqual(['io', 'europa', 'ganymede', 'callisto']);
    expect(moons).toEqual(objectRegistry.require('jupiter').body.satellites!.featured);
  });
});

describe('visibility per level', () => {
  it('shows the Sun and the planets at the top level', () => {
    const visible = objectRegistry.visibleAt('SOLAR_SYSTEM', null);
    expect(visible).toHaveLength(21);
    expect(visible.map((body) => body.id)).toContain('sun');
    expect(visible.map((body) => body.id)).toContain('neptune');
  });

  it('shows a planet with its featured moons one level down', () => {
    const visible = objectRegistry.visibleAt('PLANET_SYSTEM', 'saturn');
    expect(visible).toHaveLength(294);
    expect(visible.map((body) => body.id).slice(0, 9)).toEqual([
      'saturn',
      'titan',
      'enceladus',
      'rhea',
      'dione',
      'iapetus',
      'mimas',
      'tethys',
      'hyperion',
    ]);
  });

  it('shows one body at the deepest level', () => {
    const visible = objectRegistry.visibleAt('BODY_DETAIL', 'europa');
    expect(visible.map((body) => body.id)).toEqual(['europa']);
  });

  it('shows nothing below the top level without a focus', () => {
    expect(objectRegistry.visibleAt('PLANET_SYSTEM', null)).toEqual([]);
  });
});

describe('positions', () => {
  it('keeps the root at the origin', () => {
    const { position } = objectRegistry.positionOf('sun', 0);
    expect(position).toEqual({ x: 0, y: 0, z: 0 });
  });

  it('places a planet at roughly its semi-major axis', () => {
    const { position } = objectRegistry.positionOf('earth', 0);
    const distance = Math.hypot(position.x, position.y, position.z);
    const a = objectRegistry.require('earth').body.orbit?.semiMajorAxisKm ?? 0;

    // Within the eccentricity band, which is the whole range a real orbit covers.
    expect(distance).toBeGreaterThan(a * 0.95);
    expect(distance).toBeLessThan(a * 1.05);
  });

  it('moves a body over time', () => {
    const start = objectRegistry.positionOf('earth', 0).position;
    const later = objectRegistry.positionOf('earth', 90).position;

    const travelled = Math.hypot(later.x - start.x, later.y - start.y, later.z - start.z);
    expect(travelled).toBeGreaterThan(1e7);
  });

  it('returns a body to its starting point after one orbit', () => {
    const period = objectRegistry.require('europa').body.orbit?.orbitalPeriodDays ?? 0;
    const start = objectRegistry.positionOf('europa', 0).position;
    const after = objectRegistry.positionOf('europa', period).position;

    expect(after.x).toBeCloseTo(start.x, 0);
    expect(after.y).toBeCloseTo(start.y, 0);
  });

  it('admits when a position rests on incomplete elements', () => {
    const bodies = structuredClone(objectRegistry.all);
    bodies.find((body) => body.id === 'europa')!.orbit!.meanAnomalyAtEpochDeg = null;
    const incomplete = new ObjectRegistry(bodies);
    expect(objectRegistry.positionOf('earth', 0).isApproximate).toBe(false);
    expect(objectRegistry.positionOf('europa', 0).isApproximate).toBe(false);
    expect(incomplete.positionOf('europa', 0).isApproximate).toBe(true);
  });

  it('spreads moons with unknown phase instead of stacking them', () => {
    // Without a published mean anomaly every moon would start at the same
    // angle, which reads as a bug rather than as missing data.
    const bodies = structuredClone(objectRegistry.all);
    const ids = ['io', 'europa'];
    for (const id of ids)
      Object.assign(bodies.find((body) => body.id === id)!.orbit!, {
        longitudeOfAscendingNodeDeg: null,
        argumentOfPeriapsisDeg: null,
        meanAnomalyAtEpochDeg: null,
      });
    const incomplete = new ObjectRegistry(bodies);
    const angles = ids.map((id) => {
      const { position } = incomplete.positionOf(id, 0);
      return Math.atan2(position.y, position.x);
    });

    expect(new Set(angles.map((angle) => angle.toFixed(3))).size).toBe(angles.length);
  });

  it('is deterministic between runs', () => {
    const first = objectRegistry.positionOf('titan', 3).position;
    const second = objectRegistry.positionOf('titan', 3).position;
    expect(first).toEqual(second);
  });
});

describe('search', () => {
  it('finds a body by its Russian name', () => {
    expect(objectRegistry.search('Европа').map((body) => body.id)).toContain('europa');
  });

  it('finds a body by its English name, case-insensitively', () => {
    expect(objectRegistry.search('ganymede').map((body) => body.id)).toContain('ganymede');
  });

  it('finds a body by a fragment of its id', () => {
    expect(objectRegistry.search('sat').map((body) => body.id)).toContain('saturn');
  });

  it('returns nothing for an empty query rather than everything', () => {
    expect(objectRegistry.search('   ')).toEqual([]);
  });
});
