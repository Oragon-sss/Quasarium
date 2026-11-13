import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateCatalogue } from '@data/schema/celestialBody';
import { auditBody } from '../../../scripts/atlas-audit';
import {
  buildMoonDrafts,
  moonSnapshotSchema,
  validateDrafts,
  type MoonSnapshot,
} from '../../../scripts/moon-drafts';

const snapshot = moonSnapshotSchema.parse(
  JSON.parse(readFileSync('docs/atlas/drafts/source-2026-10-25.json', 'utf8')),
);
const active = validateCatalogue(
  readdirSync('src/data/bodies')
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(readFileSync(`src/data/bodies/${file}`, 'utf8')) as unknown),
).bodies.filter((body) => !['mimas', 'tethys', 'hyperion', 'umbriel'].includes(body.id));

describe('prepared moon records, not active scene', () => {
  it('builds four reproducible sourced records with no input mutation', () => {
    const before = JSON.stringify(snapshot);
    const drafts = buildMoonDrafts(snapshot);
    expect(drafts.map((body) => body.id)).toEqual(['mimas', 'tethys', 'hyperion', 'umbriel']);
    expect(
      validateDrafts(
        active,
        drafts,
        snapshot.bodies.map(({ id, parentId }) => ({ id, parentId })),
      ),
    ).toEqual([]);
    expect(drafts.every((body) => body.provenance.length === 12)).toBe(true);
    expect(JSON.stringify(snapshot)).toBe(before);
    expect(buildMoonDrafts(snapshot)).toEqual(drafts);
  });
  it('converts SI G to km³ before deriving mass, with no false measured precision', () => {
    const mimas = buildMoonDrafts(snapshot)[0]!;
    expect(mimas.physical.massKg!).toBeGreaterThan(3e19);
    expect(mimas.physical.massKg!).toBeLessThan(4e19);
    expect(mimas.physical.massKg! / 1e19).toBeCloseTo(3.7509401729, 8);
    const entry = mimas.provenance.find((source) => source.field === 'physical.massKg')!;
    expect(entry.note).toContain('NIST');
    expect(entry.note).toContain('not propagated');
    expect(entry.uncertainty).toBeUndefined();
  });
  it('does not confuse omega, M, node, orbital and spin periods or reference planes', () => {
    const drafts = buildMoonDrafts(snapshot);
    expect(drafts[0]!.orbit).toMatchObject({
      argumentOfPeriapsisDeg: 160.4,
      meanAnomalyAtEpochDeg: 275.3,
      longitudeOfAscendingNodeDeg: 66.2,
      orbitalPeriodDays: 0.942422,
      referenceFrame: 'Laplace plane',
    });
    expect(drafts[3]!.orbit).toMatchObject({
      semiMajorAxisKm: 265986,
      inclinationDeg: 0.1,
      epoch: '2000-01-01.5',
      referenceFrame: 'Equatorial plane',
    });
    expect(drafts.every((body) => body.physical.rotationPeriodHours === null)).toBe(true);
  });
  it('rejects duplicate/missing bodies, wrong units and unsupported frame/model combinations', () => {
    const duplicate = structuredClone(snapshot);
    duplicate.bodies[1] = duplicate.bodies[0]!;
    expect(moonSnapshotSchema.safeParse(duplicate).success).toBe(false);
    expect(
      moonSnapshotSchema.safeParse({ ...snapshot, g: { ...snapshot.g, unit: 'km^3 kg^-1 s^-2' } }).success,
    ).toBe(false);
    const wrong = structuredClone(snapshot);
    wrong.bodies[3]!.orbit.frame = 'Laplace plane';
    expect(moonSnapshotSchema.safeParse(wrong).success).toBe(false);
    const incomplete = { ...snapshot, bodies: snapshot.bodies.slice(1) };
    expect(moonSnapshotSchema.safeParse(incomplete).success).toBe(false);
    const wrongEpoch = structuredClone(snapshot) as unknown as {
      bodies: Array<{ orbit: { epoch: string } }>;
    };
    wrongEpoch.bodies[0]!.orbit.epoch = 'J2050';
    expect(moonSnapshotSchema.safeParse(wrongEpoch).success).toBe(false);
  });
  it('keeps every unresolved nullable field declared rather than inventing absence', () => {
    for (const body of buildMoonDrafts(snapshot)) {
      const audit = auditBody(body);
      expect(audit.missing).toHaveLength(11);
      expect(audit.missing.every((gap) => gap.declared)).toBe(true);
      expect(audit.declaredButPopulated).toEqual([]);
      expect(body.environment.hasRings).toBeNull();
      expect(body.highlights).toEqual([]);
    }
  });
  it('rejects overlap with active catalogue, missing/out-of-plan records and inconsistent density', () => {
    const drafts = buildMoonDrafts(snapshot);
    expect(
      validateDrafts(
        [...active, drafts[0]!],
        drafts,
        snapshot.bodies.map(({ id, parentId }) => ({ id, parentId })),
      ),
    ).toContain('draft already active: mimas');
    expect(
      validateDrafts(
        active,
        drafts.slice(1),
        snapshot.bodies.map(({ id, parentId }) => ({ id, parentId })),
      ),
    ).toContain('missing draft: mimas');
    expect(validateDrafts(active, drafts, [])).toContain('draft outside approved plan: mimas');
    const wrong = structuredClone(drafts);
    wrong[0]!.physical.densityGCm3 = 5;
    expect(
      validateDrafts(
        active,
        wrong,
        snapshot.bodies.map(({ id, parentId }) => ({ id, parentId })),
      ),
    ).toContain('draft density mismatch: mimas');
    wrong[0]!.physical.massKg = null;
    wrong[0]!.physical.densityGCm3 = null;
    expect(
      validateDrafts(
        active,
        wrong,
        snapshot.bodies.map(({ id, parentId }) => ({ id, parentId })),
      ),
    ).toContain('incomplete scientific draft: mimas');
  });
  it('fails source validation for populated values without provenance and keeps active IDs unchanged', () => {
    const malformed = structuredClone(snapshot) as MoonSnapshot;
    malformed.bodies[0]!.orbit.meanAnomalyDeg = Number.NaN;
    expect(() => buildMoonDrafts(malformed)).toThrow();
    const draft = buildMoonDrafts(snapshot)[0]!;
    draft.provenance = draft.provenance.filter((source) => source.field !== 'physical.radiusKm');
    expect(
      validateDrafts(
        active,
        [draft],
        snapshot.bodies.map(({ id, parentId }) => ({ id, parentId })),
      ).some((error) => error.includes('no provenance')),
    ).toBe(true);
    expect(active).toHaveLength(482);
    expect(active.filter((body) => ['mimas', 'tethys', 'hyperion', 'umbriel'].includes(body.id))).toEqual([]);
  });
});
