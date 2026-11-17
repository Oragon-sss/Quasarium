import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { buildParentMoonCounts, PARENT_COUNTS, PARENT_COUNT_ROOT } from '../../../scripts/parent-moon-counts';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import snapshot from '../../../data/catalogues/satellites-2026-10-28.json';
import type { SatelliteCatalogue } from '@data/schema/satelliteCatalogue';

const satelliteSnapshot = snapshot as SatelliteCatalogue;
import { applyLaterLayers } from '../../../scripts/later-layers';
describe('dated confirmed parent counts', () => {
  it('reconciles six scientific counts with independent census identities and dated completeness sources', () => {
    const accepted = buildParentMoonCounts();
    expect(accepted).toHaveLength(6);
    for (const body of accepted) {
      const live = objectRegistry.require(body.id).body;
      expect(live).toEqual(applyLaterLayers(body));
      expect(live.satellites!.knownCount).toBe(
        satelliteSnapshot.satellites.filter((s) => s.parentId === body.id).length,
      );
      expect(live.satellites!.knownCount).toBe(PARENT_COUNTS[body.id as keyof typeof PARENT_COUNTS]);
      expect(live.satellites!.knownCountAsOf).toBe('2026-10-28');
      const host = satelliteSnapshot.hosts.find((h) => h.id === body.id)!;
      for (const field of ['satellites.knownCount', 'satellites.knownCountAsOf']) {
        const p = live.provenance.filter((p) => p.field === field);
        expect(p).toHaveLength(1);
        expect(p[0]!.retrievedAt).toBe(satelliteSnapshot.asOf);
        expect(
          host.completenessSourceIds.map((id) => satelliteSnapshot.sources.find((s) => s.id === id)!.url),
        ).toContain(p[0]!.sourceUrl);
      }
    }
  });
  it('preserves all orbital, physical, visual identity and featured fields, closing just one count TODO per parent', () => {
    for (const body of buildParentMoonCounts()) {
      const before = JSON.parse(readFileSync(`${PARENT_COUNT_ROOT}/${body.id}-before.json`, 'utf8'));
      const strip = (b: typeof body) => ({
        ...b,
        satellites: { ...b.satellites!, knownCount: null, knownCountAsOf: null },
        provenance: b.provenance.filter(
          (p) => !['satellites.knownCount', 'satellites.knownCountAsOf'].includes(p.field),
        ),
        todo: b.todo.filter((t) => !t.startsWith('TODO(data): satellites.knownCount —')),
      });
      expect(strip(body), body.id).toEqual(strip(before));
      expect(body.todo.length).toBe(before.todo.length - 1);
    }
  });
});
