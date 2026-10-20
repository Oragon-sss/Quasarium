import { describe, expect, it } from 'vitest';
import {
  waterFresnel,
  WATER_F0,
  earthOpticsGLSL,
  polarCloudBlend,
  earthVertex,
} from '@visual/bodies/earthOptics';
import { prominencePoints } from '@visual/sun/SolarActivity';
import { surfaceMaps } from '@visual/bodies/surfaceMaps';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { solarLimb, photosphereFragment, SOLAR_DISCLOSURE } from '@visual/sun/photosphere';

describe('ocean readability and sourced solar rendering', () => {
  it('keeps the photosphere seam-free, antialiased and explicitly modelled', () => {
    expect(photosphereFragment).not.toContain('texture2D');
    expect(photosphereFragment).toContain('normalize(vPosition)');
    expect(photosphereFragment).toContain('fwidth');
    expect(SOLAR_DISCLOSURE).toContain('не фотография');
    expect(SOLAR_DISCLOSURE).toContain('не единая реальная экспозиция');
    expect(solarLimb(1)).toBe(1);
    expect(solarLimb(0)).toBe(0.5);
    expect(solarLimb(-1)).toBe(0.5);
    expect(solarLimb(2)).toBe(1);
  });
  it('uses geographic water coverage, retaining a fallback and matte ice', () => {
    expect(earthOpticsGLSL).toContain('uHasWater ? texture2D(uWaterMap,uv).r');
    expect(surfaceMaps['earth-water']!.license).toBe('Public domain');
  });
  it('filters polar cloud spokes without modifying the spherical vertices', () => {
    expect(polarCloudBlend(0.5)).toBe(0);
    expect(polarCloudBlend(0.85)).toBe(0);
    expect(polarCloudBlend(1)).toBe(1);
    expect(polarCloudBlend(0)).toBe(1);
    expect(polarCloudBlend(0.96)).toBeCloseTo(polarCloudBlend(0.04));
    expect(earthVertex).toContain('modelMatrix*vec4(position,1.0)');
    expect(earthVertex).not.toContain('displace');
  });
  it('replaces the rejected RGB floor with bounded view-dependent water reflection', () => {
    expect(waterFresnel(1)).toBe(WATER_F0);
    expect(waterFresnel(0)).toBe(1);
    expect(waterFresnel(0.1)).toBeGreaterThan(waterFresnel(0.8));
    expect(waterFresnel(-1)).toBe(1);
    expect(waterFresnel(2)).toBe(WATER_F0);
    expect(earthOpticsGLSL).not.toContain('max(color,vec3');
    expect(earthOpticsGLSL).toContain('normalize(vWorldView)');
    expect(earthOpticsGLSL).toContain('vec3 H=normalize(L+V)');
  });
  it('pins historical cloud tiers without invented higher resolution', () => {
    const maps = JSON.parse(readFileSync('assets/licenses/surface-provenance.json', 'utf8')) as Array<{
      body: string;
      width: number;
      file: string;
      sha256: string;
    }>;
    const clouds = maps.filter((m) => m.body === 'earth-clouds');
    expect(clouds.map((m) => m.width)).toEqual([1024, 2048, 2048]);
    for (const m of clouds)
      expect(createHash('sha256').update(readFileSync(m.file)).digest('hex')).toBe(m.sha256);
    expect(surfaceMaps.earth!.description).toContain('приближённая визуальная модель');
    expect(surfaceMaps['earth-clouds']!.description).toContain('не текущая погода');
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
