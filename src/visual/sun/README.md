# Approved Sun: A + C + J

## Update 2026-10-16: owner requested a real texture and more realistic effects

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
