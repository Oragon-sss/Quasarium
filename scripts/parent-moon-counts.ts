import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { celestialBodySchema } from '../src/data/schema/celestialBody';
import { satelliteCatalogueSchema } from '../src/data/schema/satelliteCatalogue';
import {
  satelliteSourceManifestSchema,
  verifySatelliteSources,
  buildSatelliteCatalogue,
} from './satellite-catalogue';
export const PARENT_COUNT_ROOT = 'data/raw-snapshots/p1-02b-counts-2026-11-14';
export const PARENT_COUNTS = {
  earth: 1,
  mars: 2,
  jupiter: 115,
  saturn: 293,
  uranus: 29,
  neptune: 16,
} as const;
export function buildParentMoonCounts() {
  const root = 'data/raw-snapshots/satellites-2026-10-28';
  const manifest = satelliteSourceManifestSchema.parse(
    JSON.parse(readFileSync(root + '/manifest.json', 'utf8')),
  );
  const raw = verifySatelliteSources(
    manifest,
    Object.fromEntries(manifest.sources.map((s) => [s.file, readFileSync(root + '/' + s.file)])),
  );
  const source = buildSatelliteCatalogue(manifest, raw, []).catalogue;
  const census = satelliteCatalogueSchema.parse(
    JSON.parse(readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8')),
  );
  if (
    source.asOf !== '2026-10-28' ||
    census.asOf !== source.asOf ||
    JSON.stringify(source.hosts) !== JSON.stringify(census.hosts) ||
    JSON.stringify(source.sources) !== JSON.stringify(census.sources)
  )
    throw Error('Frozen count/source census drift');
  const beforeManifest = JSON.parse(readFileSync(PARENT_COUNT_ROOT + '/manifest.json', 'utf8')) as {
    records: Array<{ id: string; file: string; sha256: string }>;
  };
  if (beforeManifest.records.length !== 6) throw Error('Parent baseline scope');
  return Object.entries(PARENT_COUNTS).map(([id, count]) => {
    const matches = beforeManifest.records.filter((r) => r.id === id && r.file === id + '-before.json');
    if (matches.length !== 1) throw Error('Parent baseline identity ' + id);
    const bytes = readFileSync(PARENT_COUNT_ROOT + '/' + matches[0]!.file);
    if (createHash('sha256').update(bytes).digest('hex') !== matches[0]!.sha256)
      throw Error('Parent baseline SHA ' + id);
    const before = celestialBodySchema.parse(JSON.parse(bytes.toString('utf8')));
    const host = census.hosts.find((h) => h.id === id)!;
    if (
      before.id !== id ||
      before.kind !== 'planet' ||
      before.satellites?.knownCount !== null ||
      before.satellites.knownCountAsOf !== null ||
      host.count !== count
    )
      throw Error('Unreviewed parent count ' + id);
    const sources = host.completenessSourceIds.map((s) => census.sources.find((r) => r.id === s)!);
    if (sources.length !== 1 || !sources[0]) throw Error('Parent count completeness source ' + id);
    const source = sources[0];
    const todo = before.todo.filter((t) => !t.startsWith('TODO(data): satellites.knownCount —'));
    if (todo.length !== before.todo.length - 1) throw Error('Parent count TODO ' + id);
    return celestialBodySchema.parse({
      ...before,
      satellites: { ...before.satellites, knownCount: count, knownCountAsOf: census.asOf },
      todo,
      provenance: [
        ...before.provenance,
        ...['knownCount', 'knownCountAsOf'].map((field) => ({
          field: 'satellites.' + field,
          source:
            id === 'earth'
              ? 'NASA Science — Moon facts'
              : 'JPL — Planetary Satellite Discovery Circumstances',
          sourceUrl: source.url,
          retrievedAt: source.retrievedAt,
          note: `Confirmed membership in frozen2026-10-28 census; ${count} natural satellites. Count is independent of featured/visible models. Date is source snapshot, not current-world census or edit date; raw source SHA verified offline.`,
        })),
      ],
    });
  });
}
