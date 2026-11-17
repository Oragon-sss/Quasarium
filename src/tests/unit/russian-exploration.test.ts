import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { IKI_SNAPSHOT_ROOT, RUSSIAN_EXPLORATION, explorationFor } from '@data/russianExploration';
import { objectRegistry } from '@core/engine/ObjectRegistry';

const manifest = JSON.parse(readFileSync(`${IKI_SNAPSHOT_ROOT}/manifest.json`, 'utf8')) as {
  sources: Array<{ id: string; file: string; url: string; sha256: string }>;
};

describe('Russian exploration facts (ИКИ РАН)', () => {
  it('pins every snapshot by SHA-256 and every fact to an exact fragment of it', () => {
    for (const source of manifest.sources) {
      const bytes = readFileSync(`${IKI_SNAPSHOT_ROOT}/${source.file}`);
      expect(createHash('sha256').update(bytes).digest('hex'), source.file).toBe(source.sha256);
    }
    for (const item of RUSSIAN_EXPLORATION) {
      const source = manifest.sources.find((s) => s.file === item.snapshot);
      expect(source, item.mission).toBeDefined();
      expect(source!.url).toBe(item.url);
      const text = readFileSync(`${IKI_SNAPSHOT_ROOT}/${item.snapshot}`, 'utf8').replace(/\s+/g, ' ');
      for (const fragment of item.evidence) expect(text, `${item.mission}: ${fragment}`).toContain(fragment);
      expect(objectRegistry.get(item.bodyId), item.bodyId).toBeDefined();
    }
  });

  it('covers Mercury, Venus, the Moon and Mars, at most three items each', () => {
    for (const id of ['mercury', 'venus', 'moon', 'mars']) {
      expect(explorationFor(id).length, id).toBeGreaterThan(0);
      expect(explorationFor(id).length, id).toBeLessThanOrEqual(3);
    }
    expect(explorationFor('neptune')).toEqual([]);
  });
});
