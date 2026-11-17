import { readFileSync, readdirSync } from 'node:fs';
import { isRetired } from '../../../scripts/retired-bodies';
import { describe, it, expect } from 'vitest';
import { celestialBodySchema } from '@data/schema/celestialBody';
import { ObjectRegistry, objectRegistry } from '@core/engine/ObjectRegistry';
import { coordinateMapper, isSchematicBody, prototypeShape } from '@core/scale/CoordinateMapper';
import { equatorialOrbitToEcliptic, J2000_JD_TDB } from '@data/ephemeris/referenceFrame';
import {
  buildDwarfSystems,
  DWARF_SOURCE_ROOT,
  verifyDwarfSources,
  type DwarfManifest,
} from '../../../scripts/dwarf-systems';
import { applyLaterLayers } from '../../../scripts/later-layers';
const manifest = JSON.parse(readFileSync(`${DWARF_SOURCE_ROOT}/manifest.json`, 'utf8')) as DwarfManifest;
const bytes = Object.fromEntries(
  manifest.sources.map((s) => [s.file, readFileSync(`${DWARF_SOURCE_ROOT}/${s.file}`)]),
);
const files = verifyDwarfSources(manifest, bytes);
const census = JSON.parse(readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8'));
const generated = buildDwarfSystems(manifest, files, census);
describe('dwarf systems and honest scientific placement', () => {
  it('reproduces fourteen sourced records without renaming any of the nine confirmed IDs', () => {
    expect(generated).toHaveLength(14);
    // ADR-0008: Nix, Hydra, Kerberos and Styx were removed from the atlas.
    expect(generated.filter((body) => isRetired(body.id))).toHaveLength(4);
    for (const body of generated.filter((body) => !isRetired(body.id)))
      expect(JSON.parse(readFileSync(`src/data/bodies/${body.id}.json`, 'utf8'))).toEqual(
        applyLaterLayers(body),
      );
    for (const body of generated.filter((body) => body.kind === 'moon'))
      expect(
        census.satellites.some(
          (s: { id: string; parentId: string }) => s.id === body.id && s.parentId === body.parentId,
        ),
      ).toBe(true);
    expect(generated.find((body) => body.id === 'ceres')!.classification?.groups).toEqual(['main_belt']);
  });
  it('fails closed on source corruption, identity drift and changed units', () => {
    expect(() => verifyDwarfSources(manifest, { ...bytes, 'sbdb-ceres.json': Buffer.from('{}') })).toThrow(
      'SHA mismatch',
    );
    const api = JSON.parse(files['sbdb-ceres']!);
    api.orbit.elements.find((e: { name: string }) => e.name === 'a').units = 'km';
    expect(() =>
      buildDwarfSystems(manifest, { ...files, 'sbdb-ceres': JSON.stringify(api) }, census),
    ).toThrow('units');
  });
  it('keeps unknown orbits and radii null while providing finite, static schematic slots without fake paths', () => {
    const schematic = generated.filter((b) => b.orbit === null);
    expect(schematic.map((b) => b.id).sort()).toEqual(
      ['eris-iau-1', 'haumea-iau-1', 'haumea-iau-2', 'makemake-s-2015-136472-1'].sort(),
    );
    for (const body of schematic) {
      expect(body.physical.radiusKm).toBeNull();
      expect(objectRegistry.positionOf(body.id, 0).isApproximate).toBe(true);
      expect(isSchematicBody(body.id)).toBe(true);
      const local = coordinateMapper.prototypeLocalPosition(body.id, 0);
      expect(coordinateMapper.prototypeLocalPosition(body.id, 100)).toEqual(local);
      expect(Object.values(local).every(Number.isFinite)).toBe(true);
      expect(body.todo.join(' ')).toContain('static and explicitly schematic');
    }
  });
  it('preserves units/signs/mean radius and keeps unreconciled Pluto-moon densities/masses empty', () => {
    expect(objectRegistry.require('pluto').body.physical.rotationPeriodHours).toBeCloseTo(-6.3872 * 24);
    expect(objectRegistry.require('ceres').body.physical.massKg).toBeCloseTo(938.416e18, -5);
    expect(objectRegistry.require('makemake').body.physical.radiusKm).toBe(714);
    expect(objectRegistry.require('makemake').body.physical.equatorialRadiusKm).toBe(717);
    for (const body of generated.filter((b) => b.parentId === 'pluto')) {
      expect(body.physical.massKg).toBeNull();
      expect(body.physical.densityGCm3).toBeNull();
    }
  });
  it('aligns new osculating epochs with the shared J2000 clock', () => {
    for (const body of generated.filter((b) => b.kind === 'dwarf_planet')) {
      const epoch = body.orbit!.epochJdTdb!;
      const adopted = objectRegistry.positionInEcliptic(body.id, epoch - J2000_JD_TDB).position;
      const original = objectRegistry.positionOf(body.id, 0).position;
      for (const axis of ['x', 'y', 'z'] as const) expect(adopted[axis]).toBeCloseTo(original[axis], 4);
    }
    const legacy = objectRegistry.positionOf('earth', 42);
    expect(objectRegistry.positionInEcliptic('earth', 42)).toEqual(legacy);
  });
  it('rotates Pluto-equatorial mean elements with a right-handed, length-preserving pole transform', () => {
    const basis = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ].map((p) => equatorialOrbitToEcliptic(p, 132.993, -6.163));
    // Independent axis fixtures: an ICRF-equator point tilts toward negative ecliptic Z.
    const equator = equatorialOrbitToEcliptic({ x: 1, y: 0, z: 0 }, 0, 0);
    expect(equator.x).toBeCloseTo(0, 12);
    expect(equator.y).toBeCloseTo(0.9174820620691818, 12);
    expect(equator.z).toBeCloseTo(-0.3977771559319137, 12);
    const dot = (a: (typeof basis)[number], b: typeof a) => a.x * b.x + a.y * b.y + a.z * b.z;
    for (const p of basis) expect(dot(p, p)).toBeCloseTo(1, 12);
    expect(dot(basis[0]!, basis[1]!)).toBeCloseTo(0, 12);
    const cross = {
      x: basis[0]!.y * basis[1]!.z - basis[0]!.z * basis[1]!.y,
      y: basis[0]!.z * basis[1]!.x - basis[0]!.x * basis[1]!.z,
      z: basis[0]!.x * basis[1]!.y - basis[0]!.y * basis[1]!.x,
    };
    expect(dot(cross, basis[2]!)).toBeCloseTo(1, 12);
    const charon = objectRegistry.positionInEcliptic('pluto-iau-1', 0).position;
    expect(dot(charon, basis[2]!)).toBeCloseTo(0, 8);
    expect(Math.abs(charon.z)).toBeGreaterThan(1000);
  });
  it('rejects half-defined scientific poles and keeps dwarf primaries separate from eight planets', () => {
    const broken = structuredClone(generated.find((b) => b.id === 'pluto-iau-1')!);
    delete broken.orbit!.framePoleDecDeg;
    expect(celestialBodySchema.safeParse(broken).success).toBe(false);
    expect(objectRegistry.planets).toHaveLength(8);
    expect(objectRegistry.primaries).toHaveLength(13);
    expect(objectRegistry.featuredMoons('pluto')).toHaveLength(1);
    expect(objectRegistry.featuredMoons('ceres')).toHaveLength(0);
    expect(objectRegistry.search('MK2').map((body) => body.id)).toEqual(['makemake-s-2015-136472-1']);
    expect(coordinateMapper.prototypeVisualRadius('haumea')).toBe(
      coordinateMapper.prototypeRadius('haumea') * Math.max(...prototypeShape('haumea')),
    );
    expect(
      new ObjectRegistry(
        readdirSync('src/data/bodies')
          .filter((f) => f.endsWith('.json'))
          .map((f) => JSON.parse(readFileSync(`src/data/bodies/${f}`, 'utf8'))),
      ).all,
    ).toHaveLength(41);
  });
});
