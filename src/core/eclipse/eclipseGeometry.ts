import { objectRegistry } from '@core/engine/ObjectRegistry';

/**
 * Real-scale geometry of a solar eclipse for the teaching page (ADR-0010).
 *
 * Frame: Earth at the origin, lengths in Earth radii (ER), the ecliptic is the
 * x–z plane, y points to ecliptic north, the Sun lies far along −x. All sizes,
 * the Moon's mean distance, its eccentricity and its 5.16° tilt come from the
 * atlas data; only the drawing compresses distances, never this computation.
 */
export const AU_KM = 149_597_870.7;

export type MoonDistance = 'perigee' | 'mean' | 'apogee';

export interface EclipseInput {
  /** Moon's longitude around Earth, degrees; 180° puts it between Earth and the Sun. */
  moonDeg: number;
  /** Longitude of the ascending node of the Moon's orbit, degrees. */
  nodeDeg: number;
  distance: MoonDistance;
}

export type EclipseKind = 'total' | 'annular' | 'partial' | 'none';

export interface EclipseState {
  earthRadiusKm: number;
  /** Positions and radii in Earth radii. */
  sun: { x: number; y: number; z: number; r: number };
  moon: { x: number; y: number; z: number; r: number };
  moonDistanceEr: number;
  /** Observer on Earth closest to the shadow axis (unit vector). */
  observer: { x: number; y: number; z: number };
  /** Angular radii and separation seen by that observer, radians. */
  sunAngular: number;
  moonAngular: number;
  separation: number;
  /** Share of the Sun's disc still visible for that observer, 0…1. */
  visible: number;
  kind: EclipseKind;
  /** Shadow radii (ER) where the shadow axis crosses Earth's distance. */
  umbraRadiusAtEarth: number;
  penumbraRadiusAtEarth: number;
}

interface Constants {
  earthKm: number;
  moonKm: number;
  sunKm: number;
  moonAKm: number;
  eccentricity: number;
  inclinationDeg: number;
}

let constants: Constants | null = null;
export function eclipseConstants(): Constants {
  if (constants) return constants;
  const earth = objectRegistry.require('earth').body;
  const moon = objectRegistry.require('moon').body;
  const sun = objectRegistry.require('sun').body;
  const need = (value: number | null | undefined, name: string) => {
    if (value == null) throw new Error(`eclipse needs ${name}`);
    return value;
  };
  constants = {
    earthKm: need(earth.physical.radiusKm, 'Earth radius'),
    moonKm: need(moon.physical.radiusKm, 'Moon radius'),
    sunKm: need(sun.physical.radiusKm, 'Sun radius'),
    moonAKm: need(moon.orbit?.semiMajorAxisKm, 'Moon semi-major axis'),
    eccentricity: need(moon.orbit?.eccentricity, 'Moon eccentricity'),
    inclinationDeg: need(moon.orbit?.inclinationDeg, 'Moon inclination'),
  };
  return constants;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
type V = { x: number; y: number; z: number };
const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y + a.z * b.z;
const len = (a: V) => Math.sqrt(dot(a, a));
const scale = (a: V, k: number): V => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const cross = (a: V, b: V): V => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

/** Angle between two directions, accurate for the tiny angles involved. */
export function angleBetween(a: V, b: V): number {
  return Math.atan2(len(cross(a, b)), dot(a, b));
}

/** Visible share of a disc of angular radius rs covered by a disc rm at separation d. */
export function visibleFraction(rs: number, rm: number, d: number): number {
  if (d >= rs + rm) return 1;
  if (d <= Math.abs(rs - rm)) return rm >= rs ? 0 : 1 - (rm * rm) / (rs * rs);
  const a1 = rs * rs * Math.acos((d * d + rs * rs - rm * rm) / (2 * d * rs));
  const a2 = rm * rm * Math.acos((d * d + rm * rm - rs * rs) / (2 * d * rm));
  const a3 = 0.5 * Math.sqrt(Math.max(0, (-d + rs + rm) * (d + rs - rm) * (d - rs + rm) * (d + rs + rm)));
  return Math.max(0, 1 - (a1 + a2 - a3) / (Math.PI * rs * rs));
}

export function moonDistanceKm(mode: MoonDistance): number {
  const c = eclipseConstants();
  return mode === 'perigee'
    ? c.moonAKm * (1 - c.eccentricity)
    : mode === 'apogee'
      ? c.moonAKm * (1 + c.eccentricity)
      : c.moonAKm;
}

/** The Moon's direction (unit) for a longitude on its tilted orbit. */
export function moonDirection(moonDeg: number, nodeDeg: number): V {
  const i = rad(eclipseConstants().inclinationDeg);
  const node = rad(nodeDeg);
  const u = rad(moonDeg) - node;
  // Rotate the in-orbit position about the node line by the inclination.
  const inPlane = { x: Math.cos(u), z: Math.sin(u) };
  const x = inPlane.x * Math.cos(node) - inPlane.z * Math.cos(i) * Math.sin(node);
  const z = inPlane.x * Math.sin(node) + inPlane.z * Math.cos(i) * Math.cos(node);
  const y = inPlane.z * Math.sin(i);
  return { x, y, z };
}

export function eclipseState(input: EclipseInput): EclipseState {
  const c = eclipseConstants();
  const er = c.earthKm;
  const sun = { x: -AU_KM / er, y: 0, z: 0, r: c.sunKm / er };
  const moonDistanceEr = moonDistanceKm(input.distance) / er;
  const dir = moonDirection(input.moonDeg, input.nodeDeg);
  const moon = { ...scale(dir, moonDistanceEr), r: c.moonKm / er };

  // Shadow axis: from the Sun's centre through the Moon's centre.
  const axis = scale(sub(moon, sun), 1 / len(sub(moon, sun)));
  const toEarth = scale(moon, -1);
  const along = dot(toEarth, axis);
  // Closest point of the axis to Earth's centre, then the nearest surface point.
  const closest = { x: moon.x + axis.x * along, y: moon.y + axis.y * along, z: moon.z + axis.z * along };
  const missEr = len(closest);
  const hits = along > 0 && missEr < 1;
  let observer: V;
  if (along <= 0) {
    // Moon behind Earth (full-moon side): no solar eclipse; observe the subsolar point.
    observer = { x: -1, y: 0, z: 0 };
  } else if (hits) {
    const back = Math.sqrt(1 - missEr * missEr);
    observer = sub(closest, scale(axis, back));
  } else {
    observer = scale(closest, 1 / missEr);
  }

  const toSun = sub(sun, observer);
  const toMoon = sub(moon, observer);
  const sunAngular = Math.asin(sun.r / len(toSun));
  const moonAngular = Math.asin(moon.r / len(toMoon));
  const separation = along > 0 ? angleBetween(toSun, toMoon) : Math.PI;
  const visible = visibleFraction(sunAngular, moonAngular, separation);

  let kind: EclipseKind = 'none';
  if (visible < 1) {
    if (separation <= Math.abs(sunAngular - moonAngular))
      kind = moonAngular >= sunAngular ? 'total' : 'annular';
    else kind = 'partial';
  }

  // Shadow cross-sections at Earth's distance along the axis.
  const dSunMoon = len(sub(moon, sun));
  const umbraRadiusAtEarth = Math.max(0, moon.r - (Math.max(0, along) * (sun.r - moon.r)) / dSunMoon);
  const penumbraRadiusAtEarth = moon.r + (Math.max(0, along) * (sun.r + moon.r)) / dSunMoon;

  return {
    earthRadiusKm: er,
    sun,
    moon,
    moonDistanceEr,
    observer,
    sunAngular,
    moonAngular,
    separation,
    visible,
    kind,
    umbraRadiusAtEarth,
    penumbraRadiusAtEarth,
  };
}

/** Distance (ER, from the Moon) at which the umbra cone closes. */
export function umbraLengthEr(state: EclipseState): number {
  const dSunMoon = len(sub(state.moon, state.sun));
  return (state.moon.r * dSunMoon) / (state.sun.r - state.moon.r);
}

/**
 * Teaching example over Russia (owner request 2026-11-17): Earth is shown at
 * the June solstice (axis tilted toward the Sun by the atlas axial tilt) and
 * turned so the subsolar meridian runs through Moscow's longitude.
 */
export const EXAMPLE_LATITUDE_DEG = 56;
export const EXAMPLE_LONGITUDE_DEG = 38;

export function earthTiltDeg(): number {
  const tilt = objectRegistry.require('earth').body.physical.axialTiltDeg;
  if (tilt == null) throw new Error('eclipse needs Earth axial tilt');
  return tilt;
}

/**
 * Node longitude that puts the shadow axis over `latDeg` (geographic, on the
 * subsolar meridian) at new moon, for a tilted Earth: the axis must cross
 * Earth's distance sin(lat − tilt) Earth radii above the ecliptic.
 */
export function nodeForShadowLatitude(latDeg: number, distance: MoonDistance, moonDeg = 180): number {
  const heightEr = Math.sin(rad(latDeg - earthTiltDeg()));
  const beta = Math.asin(heightEr / (moonDistanceKm(distance) / eclipseConstants().earthKm));
  const u = Math.asin(Math.sin(beta) / Math.sin(rad(eclipseConstants().inclinationDeg)));
  return moonDeg - (u * 180) / Math.PI;
}
