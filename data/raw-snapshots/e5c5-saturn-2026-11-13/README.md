# E5-C5 · Saturn source checks

The directory retains the stage label2026-11-13. New Horizons responses were received under the updated session date2026-11-14; the per-source retrievedAt values and manifest preserve that distinction. PCK00011 is an exact unchanged copy of the previously archived2026-10-29 source, not a newly retrieved kernel. Exact response bytes, URLs and SHA-256 are recorded in manifest.json.

Five official Horizons queries are serial, geometric ICRF state vectors relative to Saturn center500@699, unitsKM-S, TDB.610 Janus,609 Phoebe,620 Paaliaq and619 Ymir use J2000 JD2451545.0.65304 S2009_S2 uses **2009-Feb-26 00:43:12 TDB =JD2454888.53**, corresponding exactly to source fractional day2009-02-26.03. S2009S2 must not be confused with the no-orbit catalogue identity S2009S1.

## Plane acceptance and limits

Janus uses the published JPL Laplace pole40.6°/83.5°; Phoebe its distinct published Laplace pole276°/67.5°. Paaliaq/Ymir use their J2000 ecliptic frame directly. No antipodes or uniform Saturn-pole substitutions are applied. The node origin is the reference plane's node on the ICRF equator, per the JPL table definitions. Source elements themselves remain in the E5-C1 frozen numerical catalogue.

For SAT480 equatorial S2009S2, the candidate fixed reference plane is PCK00011 Saturn pole evaluated at the element epoch. T=(2454888.53−2451545)/36525; RA=40.589−0.036T=40.58570452895277°; Dec=83.537−0.004T=83.53663383655031°. No BODY699 nutation terms occur in this source. This is an adopted frozen PCK-based adapter, not a pole supplied in the JPL row or a full time-varying SPICE orientation model.

An independent Python implementation compares mean-element orbit normals with r×v from these exact responses. Normal separations:Janus0.002346°, Phoebe3.970341°, Paaliaq1.182090°, Ymir0.650520°, S2009S2 0.000796°. Signed ecliptic angular momentum is positive for Janus/Paaliaq/S2009S2, negative for Phoebe/Ymir. Per-body direction gates can conservatively use cosine>0.99999/0.995/0.999/0.999/0.999999 respectively, with those signs and separate exact-source/epoch/pole checks. These thresholds qualify a fixed-plane educational adapter at selected epochs, not ephemeris accuracy.

The source mean orbits differ from osculating Horizons in phase, including about166° for Phoebe,28° for Paaliaq and24° for Ymir. Do not alter published anomalies to match the reference states. Source mean elements describe approximate shape/orientation, not precise current positions; plane precession, perturbations and coorbital exchanges are not simulated by the fixed Kepler model.

Official references: [JPL mean elements and definitions](https://ssd.jpl.nasa.gov/sats/elem/), [NAIF PCK00011](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc), [Horizons API conventions](https://ssd-api.jpl.nasa.gov/doc/horizons.html). All API query URLs are recorded with their exact response files in the manifest. Source accepted flags mean valid expected-center/epoch response, not a claim of precise orbit agreement.
