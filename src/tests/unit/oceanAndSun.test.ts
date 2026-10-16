import { describe, expect, it } from 'vitest';
import { readableOcean, OCEAN_FLOOR } from '@visual/bodies/oceanReadability';
import { prominencePoints } from '@visual/sun/SolarActivity';
import { surfaceMaps } from '@visual/bodies/surfaceMaps';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

describe('ocean readability and sourced solar rendering', () => {
  it('lifts the near-black blue fill before lighting, not neutral black or green land', () => {
    expect(readableOcean([0.0009, 0.0015, 0.006])).toEqual([...OCEAN_FLOOR]);
    for (const color of [
      [0, 0, 0],
      [0.004, 0.012, 0.003],
      [0.2, 0.3, 0.4],
      [0.9, 0.9, 0.9],
    ])
      expect(readableOcean(color)).toEqual(color);
    const lit = readableOcean([0.0009, 0.0015, 0.006]).map((v) => v * 0.55);
    expect(lit[2]).toBeGreaterThan(0.08);
    expect(lit[2]).toBeGreaterThan(lit[1]!);
  });
  it('declares the solar wavelength, historical date, source fill and model effects', () => {
    const map = surfaceMaps.sun!;
    expect(map.source).toBe('https://svs.gsfc.nasa.gov/3851/');
    for (const text of ['2011', '304 Å', 'условные цвета', 'не видимая фотосфера', 'учебная модель'])
      expect(map.description).toContain(text);
  });
  it('pins three solar tiers to the original full-sphere NASA frame', () => {
    const all = JSON.parse(readFileSync('assets/licenses/surface-provenance.json', 'utf8')) as Array<{
      body: string;
      file: string;
      sha256: string;
      source_sha256: string;
      width: number;
      height: number;
    }>;
    const maps = all.filter((m) => m.body === 'sun');
    expect(maps.map((m) => m.width)).toEqual([1024, 2048, 4096]);
    expect(new Set(maps.map((m) => m.source_sha256)).size).toBe(1);
    for (const map of maps) {
      expect(map.width / map.height).toBe(2);
      expect(createHash('sha256').update(readFileSync(map.file)).digest('hex')).toBe(map.sha256);
    }
  });
  it('anchors 3D loop footpoints below the surface and its arch above it', () => {
    for (const radius of [1, 6]) {
      const points = prominencePoints(radius, 0.95, 0.22);
      expect(points[0]!.length()).toBeLessThan(radius);
      expect(points.at(-1)!.length()).toBeLessThan(radius);
      expect(points[20]!.length()).toBeGreaterThan(radius * 1.1);
      expect(Math.max(...points.map((p) => p.length()))).toBeLessThan(radius * 1.25);
    }
  });
});
