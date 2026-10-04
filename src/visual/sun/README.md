# Approved Sun: A + C + J

Approved 2026-10-04: restrained photosphere/granulation A, local activity C, weak exterior corona J. `approved-preset.json` is the single shared desktop/mobile preset. Shaders live in Sun.tsx; noise is sampled in object-space, not UV coordinates.

- uScale: granulation frequency (95 desktop / 55 narrow canvas).
- uActivity: localized dark regions and activity; artistic, not a live solar observation.
- uLimb: edge darkening.
- uTime: slow granular evolution; paused with prefers-reduced-motion.
- uLow: simpler macro noise. Sphere 40×28 instead of 64×48, weaker corona on narrow canvas.
- uStrength: corona opacity. Corona is a camera-facing transparent plane, no bloom pipeline.

R3F owns/disposes declarative materials and geometry. Body identity includes scale. No material/geometry allocations inside useFrame. WebGL capability probing runs once per App mount and releases its temporary context, never on every render. Diagnostics and test bridge are development-only.

Remaining acceptance: actual mobile-class GPU testing, middle-distance tuning, visual approval by owner. Desktop viewport emulation is not a physical-phone benchmark. This is a first working implementation, not a final solar physics model.
