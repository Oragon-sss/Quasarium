import { describe, it, expect } from 'vitest';
import { createMainBelt, AU_KM, BELT_MAX_POINTS } from '@core/scale/mainBelt';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { ringLayouts, ringCameraExtent, hasRingModel } from '@core/scale/ringLayout';
import { ringTransforms } from '@visual/bodies/rings';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { STRUCTURE_SOURCES, jupiterRingBands, neptuneRingBands } from '@data/structures';

describe('continuous-world structures', () => {
  it('keeps curated radial values, upper bounds and unknown widths consistent with frozen primary tables', () => {
    const root = 'data/raw-snapshots/structures-2026-10-28';
    const manifest = JSON.parse(readFileSync(`${root}/manifest.json`, 'utf8')) as {
      retrievedAt: string;
      sources: Array<{ id: string; file: string; sha256: string; url: string }>;
    };
    expect(manifest.retrievedAt).toBe('2026-10-28');
    for (const source of manifest.sources) {
      const bytes = readFileSync(`${root}/${source.file}`);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(source.sha256);
      if (source.id in STRUCTURE_SOURCES)
        expect(source.url).toBe(STRUCTURE_SOURCES[source.id as keyof typeof STRUCTURE_SOURCES]);
    }
    const rows = (file: string) =>
      [...readFileSync(`${root}/${file}`, 'utf8').matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gu)].map((row) =>
        [...row[1]!.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gu)].map((cell) =>
          cell[1]!
            .replace(/<!--[\s\S]*?-->/gu, '')
            .replace(/<[^>]*>/gu, '')
            .replace(/&nbsp;/gu, ' ')
            .trim(),
        ),
      );
    const neptuneRows = rows('pds-neptune.html');
    for (const band of neptuneRingBands) {
      const source = neptuneRows.find(
        (row) => row[0] === (band.name.startsWith('Galatea') ? 'Unnamed' : band.name),
      )!;
      expect(Number(source[1]!.replace(/,/gu, ''))).toBe(band.radiusKm);
      if (band.widthKm === null) expect(source[2]!.trim()).toBe('');
      else {
        expect(Number(source[2]!.replace(/,|&lt;/gu, ''))).toBe(band.widthKm);
        expect(source[2]!.includes('&lt;')).toBe(band.widthKind === 'upper-bound');
      }
    }
    const jupiterRows = rows('usgs-rings.html');
    for (const [i, band] of jupiterRingBands.entries()) {
      const source = jupiterRows.find((row) => row[0]?.includes(`1979 J${i + 1}R`))!;
      expect(
        source[1]!
          .replace(/,/gu, '')
          .split(/\s*-\s*/u)
          .map(Number),
      ).toEqual([band.innerKm, band.outerKm]);
    }
  });
  it('keeps the statistical belt between the existing Mars and Jupiter orbits', () => {
    const { positions, axes } = createMainBelt();
    expect(axes).toHaveLength(BELT_MAX_POINTS);
    for (let i = 0; i < axes.length; i++) {
      const radius = Math.hypot(positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!);
      const planar = Math.hypot(positions[i * 3]!, positions[i * 3 + 2]!);
      expect(planar).toBeGreaterThan(coordinateMapper.prototypeOrbitRadius('mars'));
      expect(radius).toBeLessThan(coordinateMapper.prototypeOrbitRadius('jupiter'));
      expect(radius).toBeCloseTo(coordinateMapper.prototypeHeliocentricDistance(axes[i]! * AU_KM), 3);
      // Inclined orbits up to 25°: a thick torus, not a flat ring.
      expect(Math.abs(positions[i * 3 + 1]!)).toBeLessThanOrEqual(
        radius * Math.sin((25 * Math.PI) / 180) + 1e-6,
      );
    }
  });
  it('is reproducible with a bounded allocation and rejects invalid distances/sample sizes', () => {
    expect(createMainBelt(50)).toEqual(createMainBelt(50));
    expect(createMainBelt(50, 1)).not.toEqual(createMainBelt(50, 2));
    expect(() => createMainBelt(BELT_MAX_POINTS + 1)).toThrow();
    expect(() => createMainBelt(0)).toThrow();
    expect(() => coordinateMapper.prototypeHeliocentricDistance(NaN)).toThrow();
    expect(() => coordinateMapper.prototypeHeliocentricDistance(-1)).toThrow();
  });
  it('fits all four ring systems and preserves the old Saturn/Uranus camera envelopes', () => {
    expect(ringCameraExtent('saturn')).toBe(2.4);
    expect(ringCameraExtent('uranus')).toBe(2.4);
    expect(ringCameraExtent('earth')).toBe(1);
    expect(hasRingModel('toString')).toBe(false);
    for (const id of Object.keys(ringLayouts) as Array<keyof typeof ringLayouts>) {
      expect(coordinateMapper.prototypeVisualRadius(id)).toBeGreaterThan(
        coordinateMapper.prototypeRadius(id) * ringLayouts[id].outer,
      );
      expect(ringTransforms[id].axisX.dot(ringTransforms[id].normal)).toBeCloseTo(0);
      expect(ringTransforms[id].axisY.dot(ringTransforms[id].normal)).toBeCloseTo(0);
    }
  });
});
