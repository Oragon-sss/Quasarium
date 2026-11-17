import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  buildLegacyMoonOrbits,
  LEGACY_ORBIT_IDS,
  LEGACY_ORBIT_ROWS,
  LEGACY_ORBIT_ROOT,
  legacyUranusPole,
} from '../../../scripts/legacy-moon-orbits';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { J2000_OBLIQUITY } from '@data/ephemeris/referenceFrame';
import { applyLaterLayers } from '../../../scripts/later-layers';

describe('P1-02B-1 legacy moon orbital requalification', () => {
  it('ships exactly16 full sourced epoch/frame adapters and retires only the closed angle TODO', () => {
    const bodies = buildLegacyMoonOrbits();
    expect(bodies.map((b) => b.id)).toEqual(LEGACY_ORBIT_IDS);
    expect(bodies.filter((b) => b.orbit!.framePoleRaDeg !== undefined)).toHaveLength(15);
    for (const b of bodies) {
      expect(objectRegistry.require(b.id).body).toEqual(applyLaterLayers(b));
      expect(b.orbit!.epochJdTdb).toBe(2451545);
      expect(Object.values(b.orbit!).every((v) => v !== null && v !== undefined)).toBe(true);
      expect(objectRegistry.positionInEcliptic(b.id, 0).isApproximate).toBe(false);
      for (const key of Object.keys(b.orbit!)) {
        const p = b.provenance.filter((p) => p.field === `orbit.${key}`);
        expect(p, `${b.id}.${key}`).toHaveLength(1);
        expect(p[0]!.note).toContain('neither precise positions/phases');
      }
      expect(b.todo.some((t) => t.includes('table publishes only a, e, i and P'))).toBe(false);
    }
  });

  it('preserves all non-orbit values, non-orbit provenance and unrelated TODO against exact frozen before records', () => {
    for (const b of buildLegacyMoonOrbits()) {
      const before = JSON.parse(readFileSync(`${LEGACY_ORBIT_ROOT}/${b.id}-before.json`, 'utf8'));
      const strip = (record: typeof b) => ({
        ...record,
        orbit: null,
        provenance: record.provenance.filter((p) => !p.field.startsWith('orbit.')),
        todo: record.todo.filter(
          (t) =>
            !t.startsWith(
              'TODO(data): orbit.longitudeOfAscendingNodeDeg, argumentOfPeriapsisDeg, meanAnomalyAtEpochDeg —',
            ),
        ),
      });
      expect(strip(b), b.id).toEqual(strip(before));
      expect(before.orbit.meanAnomalyAtEpochDeg).toBeNull();
      expect(b.todo).toHaveLength(before.todo.length - 1);
    }
  });

  it('uses updated whole source tuples and distinct published Laplace planes rather than blanket parent planes', () => {
    const b = new Map(buildLegacyMoonOrbits().map((b) => [b.id, b]));
    expect(b.get('phobos')!.orbit!.semiMajorAxisKm).toBe(9375);
    expect(b.get('deimos')!.orbit!.semiMajorAxisKm).toBe(23457);
    expect(b.get('moon')!.orbit!.meanAnomalyAtEpochDeg).toBe(135.27);
    expect(b.get('moon')!.orbit!.longitudeOfAscendingNodeDeg).toBe(125.08);
    expect(b.get('moon')!.orbit!.framePoleRaDeg).toBeUndefined();
    expect(b.get('titan')!.orbit!.framePoleRaDeg).toBe(36.4);
    expect(b.get('titan')!.orbit!.framePoleDecDeg).toBe(84);
    expect(b.get('iapetus')!.orbit!.framePoleRaDeg).toBe(288.7);
    expect(b.get('iapetus')!.orbit!.framePoleDecDeg).toBe(78.9);
    expect(b.get('ganymede')!.orbit!.framePoleRaDeg).toBe(268.2);
    expect(b.get('callisto')!.orbit!.framePoleRaDeg).toBe(268.7);
    const pole = legacyUranusPole(readFileSync(`${LEGACY_ORBIT_ROOT}/pck00011.tpc`, 'utf8'));
    expect(pole).toEqual({ ra: 77.311, dec: 15.175 });
    for (const id of ['miranda', 'ariel', 'titania', 'oberon']) {
      expect(b.get(id)!.orbit!.framePoleRaDeg).toBe(pole.ra);
      expect(b.get(id)!.orbit!.framePoleDecDeg).toBe(pole.dec);
    }
  });

  it('retains finite positions and closed Kepler ellipses at their own source periods', () => {
    for (const b of buildLegacyMoonOrbits()) {
      const p = objectRegistry.positionInEcliptic(b.id, 0).position;
      const q = objectRegistry.positionInEcliptic(b.id, b.orbit!.orbitalPeriodDays!).position;
      expect(Object.values(p).every(Number.isFinite), b.id).toBe(true);
      // Evaluate the constant epoch delta first: adding and subtracting a large
      // JD discarded short clock intervals and broke this numerical closure.
      // The10mm roundtrip bound is not a source ephemeris accuracy claim.
      expect(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), b.id).toBeLessThan(0.00001);
    }
  });

  it('matches independent Horizons oriented normals for all16 source rows without ephemeris claims', () => {
    const cross = (a: number[], b: number[]) => [
      a[1]! * b[2]! - a[2]! * b[1]!,
      a[2]! * b[0]! - a[0]! * b[2]!,
      a[0]! * b[1]! - a[1]! * b[0]!,
    ];
    for (const id of LEGACY_ORBIT_IDS) {
      const [code] = LEGACY_ORBIT_ROWS[id];
      const text = readFileSync(`${LEGACY_ORBIT_ROOT}/${code}.txt`, 'utf8');
      const center =
        objectRegistry.require(id).body.parentId === 'earth'
          ? '399'
          : objectRegistry.require(id).body.parentId === 'mars'
            ? '499'
            : objectRegistry.require(id).body.parentId === 'jupiter'
              ? '599'
              : objectRegistry.require(id).body.parentId === 'saturn'
                ? '699'
                : '799';
      expect(text).toMatch(new RegExp(`Target body name:.*\\(${code}\\)`));
      expect(text).toMatch(new RegExp(`Center body name:.*\\(${center}\\)`));
      expect(text).toContain('GEOMETRIC cartesian states');
      expect(text).toMatch(/Reference frame\s*:\s*ICRF/);
      const cells = text.split('$$SOE')[1]!.trim().split('\n')[0]!.split(',');
      expect(Number(cells[0])).toBe(2451545);
      const v = cells.slice(2, 8).map(Number),
        n = cross(v.slice(0, 3), v.slice(3));
      const observed = [
        n[0]!,
        Math.cos(J2000_OBLIQUITY) * n[1]! + Math.sin(J2000_OBLIQUITY) * n[2]!,
        -Math.sin(J2000_OBLIQUITY) * n[1]! + Math.cos(J2000_OBLIQUITY) * n[2]!,
      ];
      const p = objectRegistry.positionInEcliptic(id, 0).position,
        q = objectRegistry.positionInEcliptic(id, 0.00001).position;
      const predicted = cross([p.x, p.y, p.z], [q.x, q.y, q.z]);
      const cosine =
        predicted.reduce((s, x, i) => s + x * observed[i]!, 0) /
        Math.hypot(...predicted) /
        Math.hypot(...observed);
      // Independent observed mean/osculating plane errors: Iapetus1.562deg,
      // Rhea0.563deg, Titan0.285deg; every other accepted row <0.13deg.
      const gate = id === 'iapetus' ? 0.999 : ['titan', 'rhea'].includes(id) ? 0.9999 : 0.99999;
      expect(cosine, id).toBeGreaterThan(gate);
      const expectedSign = ['miranda', 'ariel', 'titania', 'oberon'].includes(id) ? -1 : 1;
      expect(Math.sign(predicted[2]!), id).toBe(expectedSign);
      expect(Math.sign(observed[2]!), id).toBe(expectedSign);
    }
  });
});
