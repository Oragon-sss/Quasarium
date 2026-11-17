import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateCatalogue, type CelestialBody } from '@data/schema/celestialBody';

/**
 * These tests run against the data that actually ships, not against fixtures.
 *
 * A schema test proves the schema works. This proves the catalogue is right —
 * which is the thing a reader of the atlas actually depends on.
 */

const BODIES_DIR = 'src/data/bodies';

const rawBodies = readdirSync(BODIES_DIR)
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(join(BODIES_DIR, name), 'utf8')) as unknown);

const { bodies, errors } = validateCatalogue(rawBodies);
const byId = new Map(bodies.map((body) => [body.id, body]));
/** Asserts a value the catalogue is required to carry, so a gap fails loudly instead of silently becoming NaN. */
const value = (candidate: number | null | undefined, label: string): number => {
  if (candidate == null) throw new Error(`${label} must be present in the catalogue`);
  return candidate;
};

const need = (id: string): CelestialBody => {
  const body = byId.get(id);
  if (!body) throw new Error(`catalogue is missing "${id}"`);
  return body;
};

describe('shipped catalogue', () => {
  it('validates without a single error', () => {
    expect(errors).toEqual([]);
  });

  it('contains the Sun, eight planets, five dwarfs and 27 well-known moons', () => {
    expect(bodies.filter((body) => body.kind === 'star')).toHaveLength(1);
    expect(bodies.filter((body) => body.kind === 'planet')).toHaveLength(8);
    expect(bodies.filter((body) => body.kind === 'dwarf_planet')).toHaveLength(5);
    expect(bodies.filter((body) => body.kind === 'moon')).toHaveLength(27);
    expect(bodies).toHaveLength(41);
  });

  it('gives every populated field a source', () => {
    for (const body of bodies) {
      const sourced = new Set(body.provenance.map((entry) => entry.field));

      for (const [key, field] of Object.entries(body.physical)) {
        if (field !== null) expect(sourced, `${body.id}.physical.${key}`).toContain(`physical.${key}`);
      }
      if (body.orbit) {
        for (const [key, field] of Object.entries(body.orbit)) {
          if (field !== null) expect(sourced, `${body.id}.orbit.${key}`).toContain(`orbit.${key}`);
        }
      }
    }
  });

  it('points every source at a real NASA or JPL page', () => {
    for (const body of bodies) {
      for (const entry of body.provenance) {
        expect(entry.sourceUrl, `${body.id}.${entry.field}`).toMatch(
          /^https:\/\/(ssd\.jpl|ssd-api\.jpl|naif\.jpl|science|nssdc\.gsfc)\.nasa\.gov\//,
        );
        expect(entry.retrievedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it('declares a gap for every field it leaves empty without explanation', () => {
    for (const body of bodies) {
      if (body.physical.massKg === null) {
        expect(body.todo.join(' '), `${body.id}`).toContain('massKg');
      }
    }
  });
});

describe('catalogue structure', () => {
  it('roots the whole system at the Sun', () => {
    expect(need('sun').parentId).toBeNull();
    for (const planet of bodies.filter((body) => body.kind === 'planet')) {
      expect(planet.parentId, planet.id).toBe('sun');
    }
  });

  it('attaches every featured moon to the planet that lists it', () => {
    for (const planet of bodies.filter((body) => body.kind === 'planet')) {
      for (const moonId of planet.satellites?.featured ?? []) {
        expect(need(moonId).parentId, moonId).toBe(planet.id);
      }
    }
  });

  it('lists the featured moons the MVP promises', () => {
    expect(need('earth').satellites?.featured).toEqual(['moon']);
    expect(need('mars').satellites?.featured).toEqual(['phobos', 'deimos']);
    expect(need('jupiter').satellites?.featured).toHaveLength(4);
    expect(need('jupiter').satellites?.featured.slice(0, 4)).toEqual([
      'io',
      'europa',
      'ganymede',
      'callisto',
    ]);
    // ADR-0008: well-known moons only; the dated census count stays on the planet.
    expect(need('saturn').satellites?.featured).toHaveLength(7);
    expect(need('saturn').satellites?.knownCount).toBe(293);
    expect(need('uranus').satellites?.featured).toHaveLength(5);
    expect(need('neptune').satellites?.featured).toHaveLength(3);
    expect(need('neptune').satellites?.featured).toContain('triton');
  });

  it('supports the three reference journeys end to end', () => {
    for (const [planetId, moonId] of [
      ['earth', 'moon'],
      ['jupiter', 'europa'],
      ['saturn', 'titan'],
    ] as const) {
      const planet = need(planetId);
      const moon = need(moonId);

      expect(planet.satellites?.featured).toContain(moonId);
      expect(moon.parentId).toBe(planetId);
      expect(moon.orbit?.semiMajorAxisKm).toBeGreaterThan(0);
      expect(planet.orbit?.semiMajorAxisKm).toBeGreaterThan(0);
    }
  });

  it('names every body in both languages', () => {
    for (const body of bodies) {
      expect(body.names.ru.length, body.id).toBeGreaterThan(0);
      expect(body.names.en.length, body.id).toBeGreaterThan(0);
      if (body.kind === 'moon' && body.names.designation) expect(body.names.en).toBe(body.names.designation);
      else expect(body.names.ru).not.toBe(body.names.en);
    }
  });
});

describe('physical plausibility', () => {
  it('keeps density consistent with mass and radius', () => {
    // The check that catches a unit slip: a wrong unit is off by orders of
    // magnitude, which no amount of rounding can explain away.
    for (const body of bodies) {
      const { radiusKm, massKg, densityGCm3 } = body.physical;
      if (radiusKm === null || massKg === null || densityGCm3 === null) continue;

      const volumeCm3 = (4 / 3) * Math.PI * (radiusKm * 1e5) ** 3;
      const derived = (massKg * 1000) / volumeCm3;
      expect(Math.abs(derived - densityGCm3) / densityGCm3, body.id).toBeLessThan(0.05);
    }
  });

  it('orders the planets outward from the Sun as expected', () => {
    const order = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
    const distances = order.map((id) => need(id).orbit?.semiMajorAxisKm ?? 0);

    for (let i = 1; i < distances.length; i += 1) {
      expect(distances[i], `${order[i]} must be farther than ${order[i - 1]}`).toBeGreaterThan(
        distances[i - 1]!,
      );
    }
  });

  it('makes Jupiter the most massive planet and Mercury the least', () => {
    const planets = bodies.filter((body) => body.kind === 'planet');
    const masses = planets.map((planet) => ({ id: planet.id, mass: planet.physical.massKg ?? 0 }));
    const heaviest = masses.reduce((a, b) => (b.mass > a.mass ? b : a));
    const lightest = masses.reduce((a, b) => (b.mass < a.mass ? b : a));

    expect(heaviest.id).toBe('jupiter');
    expect(lightest.id).toBe('mercury');
  });

  it('records Venus and Uranus as rotating retrograde', () => {
    expect(need('venus').physical.rotationPeriodHours).toBeLessThan(0);
    expect(need('uranus').physical.rotationPeriodHours).toBeLessThan(0);
    expect(need('earth').physical.rotationPeriodHours).toBeGreaterThan(0);
  });

  it('records Triton on a retrograde orbit', () => {
    // The only featured moon that orbits backwards; an inclination above 90°
    // is how that is expressed, and losing it would be a real data regression.
    expect(need('triton').orbit?.inclinationDeg).toBeGreaterThan(90);
  });

  it('agrees with independently known values for Earth', () => {
    const earth = need('earth');
    expect(earth.physical.radiusKm).toBeCloseTo(6371, 0);
    expect(value(earth.physical.massKg, 'earth.physical.massKg') / 1e24).toBeCloseTo(5.972, 2);
    expect(earth.physical.surfaceGravityMs2).toBeCloseTo(9.8, 1);
    expect(value(earth.orbit?.semiMajorAxisKm, 'earth.orbit.semiMajorAxisKm') / 1.495978707e8).toBeCloseTo(
      1,
      4,
    );
  });

  it('agrees with independently known values for the Moon', () => {
    const moon = need('moon');
    expect(moon.physical.radiusKm).toBeCloseTo(1737.4, 1);
    expect(moon.orbit?.semiMajorAxisKm).toBe(384400);
    expect(moon.orbit?.orbitalPeriodDays).toBeCloseTo(27.322, 2);
  });

  it('keeps every eccentricity inside the closed-orbit range', () => {
    for (const body of bodies) {
      if (body.orbit?.eccentricity == null) continue;
      expect(body.orbit.eccentricity, body.id).toBeGreaterThanOrEqual(0);
      expect(body.orbit.eccentricity, body.id).toBeLessThan(1);
    }
  });
});

describe('honesty about gaps', () => {
  it('leaves the Sun mass null rather than deriving it from a comparison', () => {
    // NASA Science states the mass only as "more than 330,000 Earths".
    // A comparison is not a measurement, and inventing a figure from it is
    // exactly what docs/05-data-model.md forbids.
    expect(need('sun').physical.massKg).toBeNull();
    expect(need('sun').todo.join(' ')).toContain('massKg');
  });

  it('dates an adopted confirmed count to its source census', () => {
    expect(need('jupiter').satellites?.knownCount).toBe(115);
    expect(need('jupiter').satellites?.knownCountAsOf).toBe('2026-10-28');
    expect(need('jupiter').todo.join(' ')).not.toContain('satellites.knownCount');
  });

  it('records zero known moons for Mercury and Venus, which a source did state', () => {
    expect(need('mercury').satellites?.knownCount).toBe(0);
    expect(need('venus').satellites?.knownCount).toBe(0);
    expect(need('mercury').satellites?.knownCountAsOf).not.toBeNull();
  });
});
