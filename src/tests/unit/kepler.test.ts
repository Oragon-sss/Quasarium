import { describe, expect, it } from 'vitest';
import {
  periodFromSemiMajorAxis,
  positionAt,
  radiusAtTrueAnomaly,
  sampleOrbit,
  solveEccentricAnomaly,
  trueAnomalyFromEccentric,
  type OrbitalElements,
} from '@data/ephemeris/kepler';

/** Earth, from src/data/bodies/earth.json (JPL approximate elements, J2000). */
const EARTH: OrbitalElements = {
  semiMajorAxisKm: 149598261.1504425,
  eccentricity: 0.01671123,
  inclinationDeg: 0.00001531,
  longitudeOfAscendingNodeDeg: 0,
  argumentOfPeriapsisDeg: 102.93768193,
  meanAnomalyAtEpochDeg: 357.52688973,
  orbitalPeriodDays: 365.256363,
};

/** Triton, whose 157.3° inclination makes it the retrograde case worth testing. */
const TRITON: OrbitalElements = {
  semiMajorAxisKm: 354800,
  eccentricity: 0,
  inclinationDeg: 157.3,
  longitudeOfAscendingNodeDeg: 0,
  argumentOfPeriapsisDeg: 0,
  meanAnomalyAtEpochDeg: 0,
  orbitalPeriodDays: 5.876994,
};

const magnitude = (v: { x: number; y: number; z: number }) => Math.hypot(v.x, v.y, v.z);

describe('Kepler equation solver', () => {
  it('returns the mean anomaly unchanged for a circular orbit', () => {
    for (const m of [0, 0.5, 1, Math.PI, 5]) {
      expect(solveEccentricAnomaly(m, 0)).toBeCloseTo(m % (2 * Math.PI), 10);
    }
  });

  it('produces a solution that satisfies M = E - e sin E', () => {
    for (const e of [0, 0.0067, 0.0554, 0.2056, 0.5, 0.9]) {
      for (const m of [0.1, 1, 2, 3, 4, 5, 6]) {
        const eccentric = solveEccentricAnomaly(m, e);
        expect(eccentric - e * Math.sin(eccentric)).toBeCloseTo(m, 9);
      }
    }
  });

  it('normalises angles outside one revolution', () => {
    const once = solveEccentricAnomaly(1, 0.2);
    const twice = solveEccentricAnomaly(1 + 2 * Math.PI, 0.2);
    expect(twice).toBeCloseTo(once, 10);
  });

  it('rejects an eccentricity a closed orbit cannot have', () => {
    expect(() => solveEccentricAnomaly(1, 1)).toThrow(RangeError);
    expect(() => solveEccentricAnomaly(1, 1.5)).toThrow(RangeError);
    expect(() => solveEccentricAnomaly(1, -0.1)).toThrow(RangeError);
  });
});

describe('anomaly conversions', () => {
  it('leaves the true anomaly equal to the eccentric anomaly on a circle', () => {
    for (const e of [0.3, 1, 2.5]) {
      expect(trueAnomalyFromEccentric(e, 0)).toBeCloseTo(e, 10);
    }
  });

  it('keeps periapsis and apoapsis fixed regardless of eccentricity', () => {
    for (const e of [0, 0.1, 0.5]) {
      expect(trueAnomalyFromEccentric(0, e)).toBeCloseTo(0, 10);
      expect(Math.abs(trueAnomalyFromEccentric(Math.PI, e))).toBeCloseTo(Math.PI, 10);
    }
  });

  it('places periapsis and apoapsis at the expected distances', () => {
    const a = 1000;
    const e = 0.2;
    expect(radiusAtTrueAnomaly(a, e, 0)).toBeCloseTo(a * (1 - e), 6);
    expect(radiusAtTrueAnomaly(a, e, Math.PI)).toBeCloseTo(a * (1 + e), 6);
  });
});

describe('position from elements', () => {
  it('holds a constant radius on a circular orbit', () => {
    const radii = [0, 1, 2, 3, 4, 5].map((days) => magnitude(positionAt(TRITON, days)));
    for (const r of radii) {
      expect(r).toBeCloseTo(TRITON.semiMajorAxisKm, 6);
    }
  });

  it('returns to the same point after exactly one period', () => {
    const start = positionAt(EARTH, 0);
    const afterOneOrbit = positionAt(EARTH, EARTH.orbitalPeriodDays);

    expect(afterOneOrbit.x).toBeCloseTo(start.x, 3);
    expect(afterOneOrbit.y).toBeCloseTo(start.y, 3);
    expect(afterOneOrbit.z).toBeCloseTo(start.z, 3);
  });

  it('keeps Earth between its perihelion and aphelion all year', () => {
    const perihelion = EARTH.semiMajorAxisKm * (1 - EARTH.eccentricity);
    const aphelion = EARTH.semiMajorAxisKm * (1 + EARTH.eccentricity);

    for (let day = 0; day < 365; day += 7) {
      const r = magnitude(positionAt(EARTH, day));
      expect(r).toBeGreaterThanOrEqual(perihelion - 1);
      expect(r).toBeLessThanOrEqual(aphelion + 1);
    }
  });

  it('reaches both perihelion and aphelion within one orbit', () => {
    const radii: number[] = [];
    for (let day = 0; day < EARTH.orbitalPeriodDays; day += 1) {
      radii.push(magnitude(positionAt(EARTH, day)));
    }

    const min = Math.min(...radii);
    const max = Math.max(...radii);

    expect(min).toBeCloseTo(EARTH.semiMajorAxisKm * (1 - EARTH.eccentricity), -4);
    expect(max).toBeCloseTo(EARTH.semiMajorAxisKm * (1 + EARTH.eccentricity), -4);
  });

  it('lifts a highly inclined orbit out of the reference plane', () => {
    // Triton at 157.3° must leave z = 0; a solver that ignores inclination
    // would return a flat orbit and this is what catches it.
    const zValues = [0, 1, 2, 3, 4, 5].map((day) => Math.abs(positionAt(TRITON, day).z));
    expect(Math.max(...zValues)).toBeGreaterThan(TRITON.semiMajorAxisKm * 0.1);
  });

  it('keeps a zero-inclination orbit flat', () => {
    const flat: OrbitalElements = { ...TRITON, inclinationDeg: 0 };
    for (let day = 0; day < 6; day += 1) {
      expect(positionAt(flat, day).z).toBeCloseTo(0, 6);
    }
  });

  it('rejects a non-positive period', () => {
    expect(() => positionAt({ ...EARTH, orbitalPeriodDays: 0 }, 1)).toThrow(RangeError);
  });
});

describe('orbit sampling', () => {
  it('returns the requested number of points', () => {
    expect(sampleOrbit(EARTH, 64)).toHaveLength(64);
  });

  it('produces a closed loop', () => {
    const points = sampleOrbit(TRITON, 32);
    const first = points[0];
    const last = points[points.length - 1];
    expect(first).toBeDefined();
    expect(last).toBeDefined();
    // The last sample sits one step before closing, so it must be near but not at the start.
    const gap = Math.hypot(first!.x - last!.x, first!.y - last!.y, first!.z - last!.z);
    expect(gap).toBeLessThan(TRITON.semiMajorAxisKm);
    expect(gap).toBeGreaterThan(0);
  });

  it('refuses a sample count too small to draw', () => {
    expect(() => sampleOrbit(EARTH, 2)).toThrow(RangeError);
  });
});

describe('period from semi-major axis', () => {
  it('reproduces the published lunar month from Earth mass and lunar distance', () => {
    // Independent cross-check: JPL publishes 27.322 days for the Moon, and the
    // solver derives it from unrelated numbers — Earth's mass and the Moon's
    // semi-major axis. Agreement means the units line up end to end.
    const derived = periodFromSemiMajorAxis(384400, 5.97217e24);
    expect(derived).toBeCloseTo(27.322, 0);
  });

  it('reproduces the sidereal year from solar mass and one astronomical unit', () => {
    const derived = periodFromSemiMajorAxis(149597870.7, 1.98892e30);
    expect(derived).toBeCloseTo(365.25, -1);
  });
});
