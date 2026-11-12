import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { celestialBodySchema, type CelestialBody } from '../src/data/schema/celestialBody';
import { buildMoonDrafts, moonSnapshotSchema } from './moon-drafts';

export const E5_IDS = ['mimas', 'tethys', 'hyperion', 'umbriel'] as const;
export function buildE5Moons(): CelestialBody[] {
  const root = 'data/raw-snapshots/e5-moons-2026-10-29';
  const manifest = JSON.parse(readFileSync(`${root}/manifest.json`, 'utf8')) as {
    sources: Array<{ id: string; file: string; sha256: string; url: string }>;
  };
  const expected = ['jpl-moon-elements', 'jpl-moon-physical', 'uranus-pole', 'umbriel-horizons-check'];
  if (
    manifest.sources.length !== expected.length ||
    expected.some((id) => manifest.sources.filter((s) => s.id === id).length !== 1)
  )
    throw new Error('Incomplete or duplicate E5 source manifest');
  for (const file of readdirSync(root))
    if (!['README.md', 'manifest.json', ...manifest.sources.map((s) => s.file)].includes(file))
      throw new Error(`Unregistered E5 source: ${file}`);
  for (const source of manifest.sources) {
    if (!/^[a-z0-9.-]+$/.test(source.file) || !/^[a-f0-9]{64}$/.test(source.sha256))
      throw new Error('Invalid E5 source path or hash');
    if (!['ssd.jpl.nasa.gov', 'naif.jpl.nasa.gov'].includes(new URL(source.url).hostname))
      throw new Error('Unexpected E5 source host');
    if (
      createHash('sha256')
        .update(readFileSync(`${root}/${source.file}`))
        .digest('hex') !== source.sha256
    )
      throw new Error(`E5 source integrity: ${source.file}`);
  }
  const pck = readFileSync(`${root}/pck00011.tpc`, 'utf8');
  const pole = (key: string) => {
    const match = new RegExp(`BODY799_POLE_${key}\\s*=\\s*\\(\\s*([+-]?[\\d.]+)`).exec(pck);
    if (!match) throw new Error(`Missing Uranus pole ${key}`);
    return Number(match[1]);
  };
  const snapshot = moonSnapshotSchema.parse(
    JSON.parse(readFileSync('docs/atlas/drafts/source-2026-10-25.json', 'utf8')),
  );
  return buildMoonDrafts(snapshot).map((body, index) => {
    const row = snapshot.bodies[index]!;
    const uranian = body.id === 'umbriel';
    body.orbit = {
      ...body.orbit!,
      epochJdTdb: 2451545,
      framePoleRaDeg: uranian ? Number(((pole('RA') + 180) % 360).toFixed(6)) : row.orbit.laplacePole!.raDeg,
      framePoleDecDeg: uranian ? -pole('DEC') : row.orbit.laplacePole!.decDeg,
    };
    for (const field of ['epochJdTdb', 'framePoleRaDeg', 'framePoleDecDeg'])
      body.provenance.push({
        field: `orbit.${field}`,
        source:
          uranian && field.startsWith('framePole')
            ? 'NAIF PCK00011 + Horizons oriented-plane check'
            : 'JPL mean satellite elements',
        sourceUrl:
          uranian && field.startsWith('framePole')
            ? 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc'
            : snapshot.orbitSource,
        retrievedAt: '2026-10-29',
        note: uranian
          ? 'TDB epoch J2000. Oriented equatorial pole is antipode of IAU north pole: RA77.311 Dec+15.175; checked against J2000 Horizons r cross v. Positive mean motion follows Umbriel retrograde-to-ecliptic direction. Fixed mean plane, not an ephemeris.'
          : 'TDB epoch J2000. Laplace pole RA/Dec relative to ICRF; node measured from reference-plane node on ICRF equator. Fixed mean plane, not a current ephemeris.',
      });
    return celestialBodySchema.parse(body);
  });
}
