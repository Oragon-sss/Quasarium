import type { Vector3Km } from './kepler';
/** IAU76/80 mean-ecliptic convention used by SBDB, J2000: 84381.448 arcsec.
 * Source: https://ssd-api.jpl.nasa.gov/doc/sbdb.html (frozen in E3 sources).
 * A fixed mean-plane transform, not precession/nutation or a SPICE ephemeris.
 */
export const J2000_JD_TDB = 2451545;
export const J2000_OBLIQUITY = ((84381.448 / 3600) * Math.PI) / 180;
export function equatorialOrbitToEcliptic(point: Vector3Km, raDeg: number, decDeg: number): Vector3Km {
  const ra = (raDeg * Math.PI) / 180,
    dec = (decDeg * Math.PI) / 180;
  const normal = { x: Math.cos(dec) * Math.cos(ra), y: Math.cos(dec) * Math.sin(ra), z: Math.sin(dec) };
  // Ascending node of the reference plane on the ICRF equator; JPL's node origin.
  const x = { x: -Math.sin(ra), y: Math.cos(ra), z: 0 };
  const y = { x: -Math.sin(dec) * Math.cos(ra), y: -Math.sin(dec) * Math.sin(ra), z: Math.cos(dec) };
  const icrf = {
    x: point.x * x.x + point.y * y.x + point.z * normal.x,
    y: point.x * x.y + point.y * y.y + point.z * normal.y,
    z: point.y * y.z + point.z * normal.z,
  };
  return {
    x: icrf.x,
    y: Math.cos(J2000_OBLIQUITY) * icrf.y + Math.sin(J2000_OBLIQUITY) * icrf.z,
    z: -Math.sin(J2000_OBLIQUITY) * icrf.y + Math.cos(J2000_OBLIQUITY) * icrf.z,
  };
}
