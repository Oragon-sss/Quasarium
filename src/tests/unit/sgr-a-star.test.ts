import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { SGR_A_FACTS, SGR_A_SNAPSHOT_ROOT, SGR_A_STAR, schwarzschildRadiusKm } from '@data/deepSky/sgrAStar';
import { objectRegistry } from '@core/engine/ObjectRegistry';

const manifest = JSON.parse(readFileSync(`${SGR_A_SNAPSHOT_ROOT}/manifest.json`, 'utf8')) as {
  sources: Array<{ file: string; url: string; sha256: string }>;
};
const text = (file: string) => readFileSync(`${SGR_A_SNAPSHOT_ROOT}/${file}`, 'utf8').replace(/\s+/g, ' ');

describe('Sagittarius A* data (prepared, outside the atlas scene)', () => {
  it('pins every snapshot, value and fact to exact source text', () => {
    for (const source of manifest.sources)
      expect(
        createHash('sha256')
          .update(readFileSync(`${SGR_A_SNAPSHOT_ROOT}/${source.file}`))
          .digest('hex'),
      ).toBe(source.sha256);
    for (const item of [...SGR_A_FACTS, ...SGR_A_STAR.provenance]) {
      const source = manifest.sources.find((s) => s.file === item.snapshot);
      expect(source?.url, item.snapshot).toBe(item.url);
      for (const fragment of item.evidence) expect(text(item.snapshot), fragment).toContain(fragment);
    }
  });

  it('derives the event horizon from the sourced mass', () => {
    const rs = schwarzschildRadiusKm(SGR_A_STAR.massSolar);
    // ~11.8 million km: about 17 solar radii, well inside Mercury's orbit.
    expect(rs).toBeGreaterThan(1.17e7);
    expect(rs).toBeLessThan(1.19e7);
    const sun = objectRegistry.require('sun').body.physical.radiusKm!;
    const mercury = objectRegistry.require('mercury').body.orbit!.semiMajorAxisKm!;
    expect(rs / sun).toBeGreaterThan(16);
    expect(rs / sun).toBeLessThan(18);
    expect(rs).toBeLessThan(mercury);
    // Not an atlas body: the Solar System scene stays as decided in ADR-0008.
    expect(objectRegistry.get(SGR_A_STAR.id)).toBeUndefined();
  });
});
