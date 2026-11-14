# P1-02B-1 · legacy orbit acceptance sources

2026-11-14. Exact-byte source preservation for16 already-active moons, not new identities or new physical/visual parameters. Manifest33 entries:16 immutable `{id}-before.json` project baselines,16 official Horizons state-vector responses,1 exact copied PCK00011. `baselineCommit` identifies the project state before accepting any orbit edits. Baselines have project sourcePath/SHA, not fabricated external URLs. The PCK copy retains original retrieval2026-10-29.

## Official vector requests

All16 queries were serial, geometric ICRF position/velocity, KM-S, TDB, exactly **2000-Jan-01 12:00 =JD2451545.0**. Manifest entries retain every actual query URL, target code, center code, filename, response SHA and retrieval date. Centers are body centers, not planetary-system barycenters:

- Moon301 →Earth399;
- Phobos401/Deimos402 →Mars499;
- Io501/Europa502/Ganymede503/Callisto504 →Jupiter599;
- Titan606/Enceladus602/Rhea605/Dione604/Iapetus608 →Saturn699;
- Miranda705/Ariel701/Titania703/Oberon704 →Uranus799.

Accepted response flags mean expected target/center/epoch geometric vectors, not a promise that the mean-element position equals the instantaneous ephemeris.

## Adopted source frames and oriented poles

All16 JPL mean-element epochs are2000-01-01.5 TDB. Their source rows remain in the frozen `satellite-parameters-2026-11-12.json`, protected by its original JPL HTML/SHA manifest. Preserve original a/e/i/P/ω/M/node; no phase tuning.

| Body/code | Model | Frame | Oriented reference-pole RA/Dec, deg |
|---|---|---|---|
| Moon301 |DE405/LE405|J2000 ecliptic|already ecliptic; no planet-pole rotation|
| Phobos401 |MAR099|local Laplace|317.7 /52.9|
| Deimos402 |MAR099|local Laplace|316.6 /53.5|
| Io501 |JUP365|local Laplace|268.1 /64.5|
| Europa502 |JUP365|local Laplace|268.1 /64.5|
| Ganymede503 |JUP365|local Laplace|268.2 /64.6|
| Callisto504 |JUP365|local Laplace|268.7 /64.8|
| Titan606 |SAT441|local Laplace|36.4 /84|
| Enceladus602 |SAT441|local Laplace|40.6 /83.5|
| Rhea605 |SAT441|local Laplace|40.6 /83.5|
| Dione604 |SAT441|local Laplace|40.6 /83.5|
| Iapetus608 |SAT441|local Laplace|288.7 /78.9|
| Miranda705 |URA182|oriented equatorial|77.311 /+15.175|
| Ariel701 |URA182|oriented equatorial|77.311 /+15.175|
| Titania703 |URA182|oriented equatorial|77.311 /+15.175|
| Oberon704 |URA182|oriented equatorial|77.311 /+15.175|

Laplace poles are the published per-row values; do not substitute a common planetary rotation pole or take an extra antipode. JPL node origin is the reference-plane node on the ICRF equator. For Uranus, PCK BODY799 IAU north is257.311°/−15.175°; the **adopted orbital equator normal is its antipode77.311°/+15.175°**, already reviewed for Umbriel. Independent vectors for all4 legacy Uranian moons confirm this orientation and negative ecliptic angular momentum. It is a fixed mean reference plane, not a time-varying full SPICE orientation.

## Independent direction qualification and limits

An independent Python Kepler/frame implementation compared source-plane orbit normals to r×v from the exact response states. Measured normal separations:

| Body | Normal separation deg | Normal cosine | Conservative cosine gate |
|---|---:|---:|---:|
|Moon|0.129550|0.999997443782|>0.99999|
|Phobos|0.043709|0.999999709013|>0.99999|
|Deimos|0.046640|0.999999668684|>0.99999|
|Io|0.053562|0.999999563040|>0.99999|
|Europa|0.044188|0.999999702602|>0.99999|
|Ganymede|0.070462|0.999999243797|>0.99999|
|Callisto|0.077333|0.999999089133|>0.99999|
|Titan|0.284134|0.999987703797|>0.9999|
|Enceladus|0.032053|0.999999843515|>0.99999|
|Rhea|0.562730|0.999951769601|>0.9999|
|Dione|0.040161|0.999999754335|>0.99999|
|Iapetus|1.561405|0.999628696633|>0.999|
|Miranda|0.028303|0.999999877992|>0.99999|
|Ariel|0.002721|0.999999998873|>0.99999|
|Titania|0.070191|0.999999249609|>0.99999|
|Oberon|0.123409|0.999997680373|>0.99999|

Both model and observed ecliptic h_z are positive for Moon/Mars/Jupiter/Saturn rows, negative for all4 Uranus rows. These per-body tolerances qualify the frame/orbital direction at the specified epoch, with separate exact-source/epoch/pole guards. They do not assert that all mean elements are accurate ephemerides.

Mean position/phase can differ substantially from Horizons: Titan156.67°, Rhea157.44°, Dione151.14°, Iapetus139.94°, Enceladus5.48°. Do not alter published M/ω/node to force position agreement. The accepted result is a complete approximate mean orbit in a stated fixed plane; it omits time-varying perturbations, resonance/precession models and ephemeris-grade phase evolution. Known phase limits remain visible to users and in the stage report.

Official primary sources checked: [JPL mean elements/definitions/warning](https://ssd.jpl.nasa.gov/sats/elem/), [NAIF PCK00011](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc), [Horizons API conventions](https://ssd-api.jpl.nasa.gov/doc/horizons.html). Original exact-byte query URLs are in the manifest. No scientific body JSON was edited by the preparation agent.
