# Approved Sun: A + C + J

## Update 2026-11-18: P1-13, photosphere-v2 (more realistic Sun)

The owner asked for a more realistic Sun. Still a procedural educational model; no image is sampled.

- Limb darkening: power law I(μ) = μ^α(λ), α ≈ −0.023 + 0.292/λ (Hestroffer & Magnan 1998, A&A 333, 338), per channel at 0.65 / 0.55 / 0.45 μm, passed as `uLimbAlpha`. The preset's linear `limbDarkening` is no longer used.
- Own near-linear response with a soft shoulder (`toneMapped={false}`): ACES had turned the disc pale cream.
- Granules: rounded bright cells with per-cell brightness, red-dark lanes of uneven width, bright points in lanes, slow shape evolution through an animated warp; skipped when sub-pixel. Frequency 0.85 × preset (was 0.65).
- Spots: table of four active regions (leader/follower/pores) in the ±10–25° belts; only the nearest spot is shaded per pixel. Faculae: magnetic network near the limb around active regions.
- `SolarActivity`: one back shell at 2.6 R with corona (true impact parameter, object-space, equatorial streamers), glow, H-alpha chromosphere rim and noise-based prominences anchored to `PROMINENCE_SITES_DEG`, visible only near the limb. Disc rays are discarded in the shader. The old tube loops are retired.
- Derivatives are taken outside branches. `uDetail` (0 on narrow canvas) skips fine texture, bright points and the facular noise without replacing the material.

Report: `docs/reports/claude/p1-13-sun-realism/report.md`.

## Update 2026-10-20: visual-05, sharp modelled photosphere

The owner rejected the blurred visual-02 EUV disc. The default is now a **procedural educational photosphere**, not a photograph, live observation or reconstructed full-Sun map. No external image is sampled by the solar shader. Historical NASA files/provenance remain untouched and linked under an archive disclosure in the card.

`photosphere.ts` samples smoothly warped 3D nearest-cell gaps: bright granular interiors, dark intergranular lanes, fixed model sunspot groups with umbra/penumbra, linear limb darkening. Object-space sampling avoids UV seams and polar pinching. Derivatives smooth unresolved detail. Granules are deliberately oversized; the warm display colour is artistic, not calibrated white-light photometry. The historical preset is retained; this iteration uses 0.65 of its granulation frequency (61.75 / 35.75).

References (read 2026-10-20; no NSO image files copied):
- [NSO / Inouye, 2023](https://nso.edu/press-release/new-images-released-by-nsfs-inouye-solar-telescope/): bright convective granules, darker lanes, umbra and penumbra. Local telescope images are NOT stretched into a claimed observed full sphere.
- [NASA Sun facts](https://science.nasa.gov/sun/facts/): photosphere and atmospheric layers. Simultaneous visible disc, corona and prominences use deliberately boosted visibility, not one physically accurate exposure.

The corona is a depth-tested 3D back shell, with radial falloff and a feathered outer edge (no billboard/postprocessing). Prominences have 3 groups × 3 thin continuous strands, or 2 × 2 in low quality; they rotate with the surface. Their projected strands disappear against the much brighter disc, removing the old foreground smile/sticker. They are model magnetic-loop shapes, not simulated MHD, observed magnetic topology or CMEs. The large legacy hover ring is suppressed for an already selected Sun; hover text and picking remain.

Uniform objects stay stable. Quality switches only update frequency/geometry; tube geometries are memoized and disposed. Animation and rotation stop under reduced motion. DEV-only diagnostics expose model/time for tests, not in the published bundle. Memory/physical-phone/user-acceptance gates remain open.

## Historical update 2026-10-16 (not visually accepted)

The surface now uses the NASA/GSFC SVS STEREO+SDO global frame from https://svs.gsfc.nasa.gov/3851/.
It is historical **304 Å EUV chromosphere**, false colour, **not visible-light photosphere** or live solar activity.
The source fills some polar gaps from a preceding time step and is for visualization, not scientific analysis.
`scripts/prepare-surface-maps.py --body sun` produces pinned 1K/2K/4K WebP derivatives without recolouring or upscaling; source, credit and hashes are in the registry/provenance.

The weak exterior corona and anchored 3D prominence loops are educational additions, not measurements of the magnetic field in that frame.
The group rotates together, no camera-facing plane. Animation stops for reduced motion; rotation speed is educational, not a physical ephemeris.
The previous A/C/J preset is retained as the fallback and historical direction; the owner's new request explicitly updates the texture and exterior effects.
Uniform identity is stable across texture/quality changes. Loop geometries are memoized/disposed, not allocated each frame; normal pointer picking ignores the effects.

## Historical procedural baseline

Approved 2026-10-04: restrained photosphere/granulation A, local activity C, weak exterior corona J. `approved-preset.json` is the single shared desktop/mobile preset. Shaders live in Sun.tsx; noise is sampled in object-space, not UV coordinates.

- uScale: granulation frequency (95 desktop / 55 narrow canvas).
- uActivity: localized dark regions and activity; artistic, not a live solar observation.
- uLimb: edge darkening.
- uTime: slow granular evolution; paused with prefers-reduced-motion.
- uLow: simpler macro noise. Sphere 40×28 instead of 64×48, weaker corona on narrow canvas.
- uStrength: corona opacity. Corona is a camera-facing transparent plane, no bloom pipeline.

R3F owns/disposes declarative materials and geometry. Body identity includes scale. No material/geometry allocations inside useFrame. WebGL capability probing runs once per App mount and releases its temporary context, never on every render. Diagnostics and test bridge are development-only.

Remaining acceptance: actual mobile-class GPU testing, middle-distance tuning, visual approval by owner. Desktop viewport emulation is not a physical-phone benchmark. This is a first working implementation, not a final solar physics model.
