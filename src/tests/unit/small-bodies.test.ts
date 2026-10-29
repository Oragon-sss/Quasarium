import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  verifySmallSources,
  buildSmallBodies,
  buildSmallSamples,
  SMALL_SOURCE_ROOT,
  type SmallManifest,
} from '../../../scripts/small-bodies';
import {
  populationSamples,
  updatePopulationPositions,
  populationExtent,
} from '@core/scale/smallBodyPopulations';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { positionAt } from '@data/ephemeris/kepler';
import { J2000_JD_TDB } from '@data/ephemeris/referenceFrame';
import { auditBody } from '../../../scripts/atlas-audit';
const manifest = JSON.parse(readFileSync(`${SMALL_SOURCE_ROOT}/manifest.json`, 'utf8')) as SmallManifest;
const bytes = Object.fromEntries(
  manifest.sources.map((s) => [s.file, readFileSync(`${SMALL_SOURCE_ROOT}/${s.file}`)]),
);
const files = verifySmallSources(manifest, bytes);
describe('sourced small-body groups', () => {
  it('keeps seven sourced heliocentric bodies distinct from eight planets, five dwarfs and moons', () => {
    const bodies = buildSmallBodies(manifest, files);
    expect(bodies.map((b) => b.id)).toEqual([
      'vesta',
      'eros',
      'bennu',
      'achilles',
      'priamus',
      'chiron',
      'chariklo',
    ]);
    expect(objectRegistry.planets).toHaveLength(8);
    expect(objectRegistry.primaries).toHaveLength(13);
    expect(objectRegistry.heliocentric).toHaveLength(20);
    expect(objectRegistry.smallBodies).toHaveLength(7);
    expect(objectRegistry.search('101955').map((b) => b.id)).toEqual(['bennu']);
    for (const body of bodies) {
      expect(JSON.parse(readFileSync(`src/data/bodies/${body.id}.json`, 'utf8'))).toEqual(body);
      expect(auditBody(body).missing.filter((f) => !f.declared)).toHaveLength(0);
      expect(body.physical.rotationPeriodHours).toBeNull();
      expect(body.satellites).toBeNull();
      expect(coordinateMapper.prototypeRadius(body.id)).toBeGreaterThanOrEqual(0.08);
    }
    expect(objectRegistry.require('bennu').body.physical.radiusKm).toBeCloseTo(0.48444 / 2, 8);
    expect(objectRegistry.require('chariklo').body.environment.hasRings).toBe(true);
  });
  it('fails closed on corrupt bytes, changed physical units and orbit class', () => {
    expect(() => verifySmallSources(manifest, { ...bytes, 'sbdb-bennu.json': Buffer.from('{}') })).toThrow(
      'SHA mismatch',
    );
    const api = JSON.parse(files['sbdb-bennu']!);
    api.phys_par.find((p: { name: string }) => p.name === 'diameter').units = 'm';
    expect(() => buildSmallBodies(manifest, { ...files, 'sbdb-bennu': JSON.stringify(api) })).toThrow(
      'Diameter unit',
    );
    api.object.orbit_class.code = 'MBA';
    expect(() => buildSmallBodies(manifest, { ...files, 'sbdb-bennu': JSON.stringify(api) })).toThrow(
      'identity/class/frame',
    );
  });
  it('reproduces bounded real samples and removes selected representatives without altering source count', () => {
    expect(buildSmallSamples(manifest, files)).toEqual(populationSamples);
    expect(populationSamples.map((s) => s.returnedCount)).toEqual([128, 128, 128]);
    expect(populationSamples.map((s) => s.records.length)).toEqual([126, 127, 126]);
    const picked = new Set(objectRegistry.smallBodies.map((b) => b.names.designation));
    for (const sample of populationSamples)
      for (const row of sample.records) expect(picked.has(row.designation)).toBe(false);
  });
  it('rejects relabelled groups and duplicate rows', () => {
    const query = JSON.parse(files['sample-trojan']!);
    query.data[0][query.fields.indexOf('class')] = 'MBA';
    expect(() => buildSmallSamples(manifest, { ...files, 'sample-trojan': JSON.stringify(query) })).toThrow(
      'class drift',
    );
    const duplicate = JSON.parse(files['sample-trojan']!);
    duplicate.data[1] = duplicate.data[0];
    expect(() =>
      buildSmallSamples(manifest, { ...files, 'sample-trojan': JSON.stringify(duplicate) }),
    ).toThrow('ordering drift');
  });
  it('places all population records in the shared Sun-centred frame at their own TDB epoch', () => {
    for (const group of ['trojan', 'near-earth', 'centaur'] as const) {
      const records = populationSamples.find((s) => s.id === group)!.records;
      const target = new Float32Array(records.length * 3);
      const epoch = records[0]!.epochJdTdb - J2000_JD_TDB;
      updatePopulationPositions(group, epoch, target);
      const original = positionAt(records[0]!, 0);
      const factor =
        coordinateMapper.prototypeHeliocentricDistance(records[0]!.semiMajorAxisKm) /
        records[0]!.semiMajorAxisKm;
      expect(target[0]).toBeCloseTo(original.x * factor, 4);
      expect(target[1]).toBeCloseTo(original.z * factor, 4);
      expect(target[2]).toBeCloseTo(original.y * factor, 4);
      expect([...target].every(Number.isFinite)).toBe(true);
      expect(() => updatePopulationPositions(group, 0, new Float32Array(3))).toThrow();
    }
    expect(populationExtent()).toBeGreaterThan(0);
  });
  it('keeps eccentric centaurs as ellipses and all sample positions inside the declared envelope', () => {
    const h = populationSamples
      .find((s) => s.id === 'centaur')!
      .records.find((r) => r.name.includes('Hidalgo'))!;
    expect(h.eccentricity).toBeGreaterThan(0.6);
    for (const group of ['trojan', 'near-earth', 'centaur'] as const)
      for (const days of [0, 8000, 40000]) {
        const records = populationSamples.find((s) => s.id === group)!.records;
        const p = new Float32Array(records.length * 3);
        updatePopulationPositions(group, days, p);
        for (let i = 0; i < records.length; i++)
          expect(Math.hypot(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!)).toBeLessThanOrEqual(
            populationExtent() + 0.001,
          );
      }
  });
});
