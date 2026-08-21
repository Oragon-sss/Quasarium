/**
 * Kepler solver: orbital elements plus a time give a position.
 *
 * The MVP deliberately stops at a Kepler approximation rather than reaching for
 * SPICE-grade accuracy (docs/adr/0004). For an educational atlas the visible
 * error is far below the visual distortion the CoordinateMapper already applies
 * on purpose — but the interface still has to say the positions are
 * approximate, and `ACCURACY_NOTE` below is the text it says it with.
 *
 * Pure module: no Three.js, no React. Positions come out in kilometres, in the
 * orbit's own reference frame. Turning them into scene coordinates is the
 * CoordinateMapper's job, not this one's.
 */

export interface OrbitalElements {
  /** Semi-major axis, km. */
  semiMajorAxisKm: number;
  eccentricity: number;
  inclinationDeg: number;
  longitudeOfAscendingNodeDeg: number;
  argumentOfPeriapsisDeg: number;
  /** Mean anomaly at the epoch, degrees. */
  meanAnomalyAtEpochDeg: number;
  /** Orbital period in days. Required to advance the mean anomaly. */
  orbitalPeriodDays: number;
}

export interface Vector3Km {
  x: number;
  y: number;
  z: number;
}

/** Shown in the UI wherever a computed position is displayed. */
export const ACCURACY_NOTE =
  'Положения тел вычисляются по кеплеровскому приближению и являются приблизительными.';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

/** Kepler's equation converges fast for small e; 12 iterations is ample for the Solar System. */
const MAX_ITERATIONS = 12;
const TOLERANCE = 1e-12;

/**
 * Solves M = E - e·sin(E) for the eccentric anomaly, by Newton-Raphson.
 *
 * Newton diverges for near-parabolic orbits, which is why the eccentricity is
 * rejected at 1 rather than quietly producing nonsense. Nothing in the MVP
 * catalogue comes close: the worst case is Mercury at e ≈ 0.206.
 */
export function solveEccentricAnomaly(meanAnomalyRad: number, eccentricity: number): number {
  if (eccentricity < 0 || eccentricity >= 1) {
    throw new RangeError(`eccentricity must be in [0, 1), received ${eccentricity}`);
  }

  const m = normaliseRadians(meanAnomalyRad);
  // A closed orbit's eccentric anomaly is near M for small e; for larger e the
  // classic M + e·sin(M) start keeps the iteration count down.
  let e = eccentricity < 0.8 ? m : Math.PI;

  for (let i = 0; i < MAX_ITERATIONS; i += 1) {
    const f = e - eccentricity * Math.sin(e) - m;
    const fPrime = 1 - eccentricity * Math.cos(e);
    const delta = f / fPrime;
    e -= delta;
    if (Math.abs(delta) < TOLERANCE) break;
  }

  return e;
}

/** True anomaly from eccentric anomaly. */
export function trueAnomalyFromEccentric(eccentricAnomalyRad: number, eccentricity: number): number {
  const halfE = eccentricAnomalyRad / 2;
  return (
    2 *
    Math.atan2(Math.sqrt(1 + eccentricity) * Math.sin(halfE), Math.sqrt(1 - eccentricity) * Math.cos(halfE))
  );
}

/** Distance from the focus at a given true anomaly, km. */
export function radiusAtTrueAnomaly(
  semiMajorAxisKm: number,
  eccentricity: number,
  trueAnomalyRad: number,
): number {
  return (
    (semiMajorAxisKm * (1 - eccentricity * eccentricity)) / (1 + eccentricity * Math.cos(trueAnomalyRad))
  );
}

/**
 * Position at `daysSinceEpoch`, in the orbit's reference frame, in kilometres.
 *
 * The frame is right-handed with the reference plane as z = 0 and the vernal
 * equinox along +x — the convention the published elements assume.
 */
export function positionAt(elements: OrbitalElements, daysSinceEpoch: number): Vector3Km {
  const {
    semiMajorAxisKm,
    eccentricity,
    inclinationDeg,
    longitudeOfAscendingNodeDeg,
    argumentOfPeriapsisDeg,
    meanAnomalyAtEpochDeg,
    orbitalPeriodDays,
  } = elements;

  if (orbitalPeriodDays <= 0) {
    throw new RangeError(`orbitalPeriodDays must be positive, received ${orbitalPeriodDays}`);
  }

  const meanMotion = TAU / orbitalPeriodDays; // radians per day
  const meanAnomaly = meanAnomalyAtEpochDeg * DEG + meanMotion * daysSinceEpoch;

  const eccentricAnomaly = solveEccentricAnomaly(meanAnomaly, eccentricity);
  const trueAnomaly = trueAnomalyFromEccentric(eccentricAnomaly, eccentricity);
  const r = radiusAtTrueAnomaly(semiMajorAxisKm, eccentricity, trueAnomaly);

  // Position in the orbital plane, periapsis along +x.
  const xOrbital = r * Math.cos(trueAnomaly);
  const yOrbital = r * Math.sin(trueAnomaly);

  // Rotate into the reference frame: argument of periapsis, then inclination,
  // then longitude of ascending node.
  const w = argumentOfPeriapsisDeg * DEG;
  const i = inclinationDeg * DEG;
  const omega = longitudeOfAscendingNodeDeg * DEG;

  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosI = Math.cos(i);
  const sinI = Math.sin(i);
  const cosO = Math.cos(omega);
  const sinO = Math.sin(omega);

  return {
    x:
      xOrbital * (cosW * cosO - sinW * sinO * cosI) -
      yOrbital * (sinW * cosO + cosW * sinO * cosI),
    y:
      xOrbital * (cosW * sinO + sinW * cosO * cosI) +
      yOrbital * (cosW * cosO * cosI - sinW * sinO),
    z: xOrbital * (sinW * sinI) + yOrbital * (cosW * sinI),
  };
}

/** Samples a full orbit, for drawing the orbital path. */
export function sampleOrbit(elements: OrbitalElements, samples = 128): Vector3Km[] {
  if (samples < 3) throw new RangeError('an orbit needs at least 3 samples to be drawable');

  const points: Vector3Km[] = [];
  for (let i = 0; i < samples; i += 1) {
    points.push(positionAt(elements, (i / samples) * elements.orbitalPeriodDays));
  }
  return points;
}

/**
 * Orbital period from the semi-major axis and the parent's mass, in days.
 * Used where a period was not published but the elements were.
 */
export function periodFromSemiMajorAxis(semiMajorAxisKm: number, parentMassKg: number): number {
  const G = 6.6743e-20; // km^3 kg^-1 s^-2, CODATA 2018
  const seconds = TAU * Math.sqrt(semiMajorAxisKm ** 3 / (G * parentMassKg));
  return seconds / 86400;
}

function normaliseRadians(angle: number): number {
  const wrapped = angle % TAU;
  return wrapped < 0 ? wrapped + TAU : wrapped;
}
