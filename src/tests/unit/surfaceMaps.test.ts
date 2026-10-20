import { describe, it, expect } from 'vitest';
import {
  ClampToEdgeWrapping,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  SphereGeometry,
  Texture,
} from 'three';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { surfaceMaps } from '@visual/bodies/surfaceMaps';
import { configureSurfaceTexture } from '@visual/bodies/useSurfaceTexture';

describe('Moon map registration and educational framing', () => {
  it('loads coverage masks as linear data without sRGB decoding', () => {
    const texture = configureSurfaceTexture(new Texture(), true);
    expect(texture.colorSpace).toBe(NoColorSpace);
    expect(texture.wrapS).toBe(RepeatWrapping);
    texture.dispose();
  });
  it('wraps longitude but not latitude, retaining sRGB and north-up loading', () => {
    const texture = configureSurfaceTexture(new Texture());
    try {
      expect(texture.wrapS).toBe(RepeatWrapping);
      expect(texture.wrapT).toBe(ClampToEdgeWrapping);
      expect(texture.colorSpace).toBe(SRGBColorSpace);
      expect(texture.flipY).toBe(true);
    } finally {
      texture.dispose();
    }
  });
  it('maps the +Z-facing meridian to the source centre without mirroring north', () => {
    const sphere = new SphereGeometry(1, 64, 48);
    try {
      const positions = sphere.getAttribute('position');
      const uv = sphere.getAttribute('uv');
      const front = Array.from({ length: positions.count }, (_, index) => index).find(
        (index) =>
          Math.abs(positions.getX(index)) < 0.001 &&
          Math.abs(positions.getY(index)) < 0.001 &&
          positions.getZ(index) > 0.999,
      );
      expect(front).toBeDefined();
      expect((uv.getX(front!) + (surfaceMaps.moon?.uvOffset ?? 0)) % 1).toBeCloseTo(0.5);
      expect(uv.getY(front!)).toBeCloseTo(0.5);
      expect(uv.getY(0)).toBe(1); // TextureLoader flipY: top source row = north.
    } finally {
      sphere.dispose();
    }
  });
  it('declares source processing and keeps non-Moon orientation unchanged', () => {
    expect(surfaceMaps.moon?.description).toContain('не для научных измерений');
    expect(surfaceMaps.moon?.description).toContain('полюса дополнены');
    expect(surfaceMaps.moon?.credit).toContain('NASA Scientific Visualization Studio');
    for (const id of ['earth', 'jupiter', 'saturn']) expect(surfaceMaps[id]?.uvOffset ?? 0).toBe(0);
  });
  it('pins all three Moon derivatives to one original and exact file hashes', () => {
    const all = JSON.parse(readFileSync('assets/licenses/surface-provenance.json', 'utf8')) as Array<{
      body: string;
      tier: string;
      width: number;
      height: number;
      file: string;
      sha256: string;
      source_sha256: string;
    }>;
    const moon = all.filter((entry) => entry.body === 'moon');
    expect(moon.map((entry) => [entry.tier, entry.width, entry.height])).toEqual([
      ['low', 1024, 512],
      ['medium', 2048, 1024],
      ['high', 4096, 2048],
    ]);
    expect(new Set(moon.map((entry) => entry.source_sha256)).size).toBe(1);
    for (const entry of moon)
      expect(createHash('sha256').update(readFileSync(entry.file)).digest('hex')).toBe(entry.sha256);
  });
});

describe('USGS satellite maps', () => {
  it.each(['europa', 'titan'])('keeps %s monochrome, north-up and centred on 180° west', (id) => {
    expect(surfaceMaps[id]?.monochrome).toBe(true);
    expect(surfaceMaps[id]?.uvOffset).toBe(0.25);
    expect(surfaceMaps[id]?.description).toContain('180° западной долготы');
    expect(surfaceMaps[id]?.description).toContain('карта не отражена');
    expect(surfaceMaps[id]?.credit).toContain('USGS');
  });
  it('distinguishes infrared surface albedo and missing data from clouds or relief', () => {
    expect(surfaceMaps.titan?.description).toContain('не видимые облака и не радар');
    expect(surfaceMaps.titan?.description).toContain('3–5%');
    expect(surfaceMaps.titan?.description).toContain('серая область — нет данных');
    expect(surfaceMaps.europa?.description).toContain('83° ю. ш. нет данных');
  });
  it.each([
    ['europa', 4096],
    ['titan', 4040],
  ] as const)('pins %s tiers without upscaling the original', (id, high) => {
    const all = JSON.parse(readFileSync('assets/licenses/surface-provenance.json', 'utf8')) as Array<{
      body: string;
      tier: string;
      width: number;
      height: number;
      file: string;
      sha256: string;
      source_sha256: string;
      source_mapping: { central_meridian_degrees: number; mirrored: boolean; longitude_direction: string };
    }>;
    const maps = all.filter((entry) => entry.body === id);
    expect(maps.map((entry) => [entry.tier, entry.width, entry.height])).toEqual([
      ['low', 1024, 512],
      ['medium', 2048, 1024],
      ['high', high, high / 2],
    ]);
    expect(new Set(maps.map((entry) => entry.source_sha256)).size).toBe(1);
    for (const entry of maps) {
      expect(entry.source_mapping).toMatchObject({
        central_meridian_degrees: 180,
        mirrored: false,
        longitude_direction: 'positive-west',
      });
      expect(createHash('sha256').update(readFileSync(entry.file)).digest('hex')).toBe(entry.sha256);
    }
  });
});
