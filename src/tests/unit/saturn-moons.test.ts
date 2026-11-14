import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildSaturnMoons, saturnEpochPole, SATURN_ROOT } from '../../../scripts/saturn-moons';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { coordinateMapper, isSchematicBody } from '@core/scale/CoordinateMapper';
import { J2000_OBLIQUITY } from '@data/ephemeris/referenceFrame';

describe('Saturn satellite package', () => {
  it('activates exact285 identities with284 orbits,8 sourced means and277 unknown radii', () => {
    const moons = buildSaturnMoons();
    expect(moons).toHaveLength(285);
    expect(new Set(moons.map((m) => m.id)).size).toBe(285);
    expect(objectRegistry.featuredMoons('saturn')).toHaveLength(293);
    expect(moons.filter((m) => m.physical.radiusKm === null)).toHaveLength(277);
    expect(moons.filter((m) => m.orbit)).toHaveLength(284);
    expect(moons.filter((m) => m.orbit?.framePoleRaDeg !== undefined)).toHaveLength(17);
    expect(moons.filter((m) => m.orbit?.epochJdTdb === 2451545)).toHaveLength(283);
    for (const moon of moons) {
      expect(objectRegistry.require(moon.id).body).toEqual(moon);
      expect(moon.physical.massKg).toBeNull();
      expect(moon.physical.rotationPeriodHours).toBeNull();
      expect(moon.physical.axialTiltDeg).toBeNull();
      expect(moon.environment.atmosphere).toBeNull();
    }
    const helene = moons.find((m) => m.id === 'saturn-iau-12')!;
    expect(helene.orbit!.meanAnomalyAtEpochDeg).toBe(-64.5);
    const phoebe = moons.find((m) => m.id === 'saturn-iau-9')!;
    expect(phoebe.orbit!.framePoleRaDeg).toBe(276);
    expect(phoebe.orbit!.framePoleDecDeg).toBe(67.5);
    expect(phoebe.orbit!.inclinationDeg).toBe(175.2);
    expect(phoebe.physical.radiusKm).toBe(106.5);
  });

  it('preserves the eight-record C5 baseline; requalified legacy orbits retain archived originals', () => {
    const hashes = {
      titan: '5dad62955c2fb02a058dffc37a687e39a8e70d3786e35c192dfe8fa69efada7e',
      enceladus: '2840bc21248e463eb68ccffac559292eddc359c17e4ce00a90b21b42385ef625',
      rhea: '9ba560608f2e98099f35a388cf6abc821a8e56cb1c6b2001c3d3dbacaa4bbb72',
      dione: '87f191a638c3426448ba74056671fd436c8ae8c3bed035df9caf575994f0c58a',
      iapetus: '190d4910d6aa342075cf8569f5a5bd9b56299bbf05ebd181d8c5e7795bebfd79',
      mimas: '1eee9050b9beace2a123704758242c55d318deeb598ed48c5a751208eb4c7577',
      tethys: 'd7cc55e8c6394f2aacf01887c6e010040ff069a3bbb0aae8f222173b3a89327b',
      hyperion: '9043f17504188360c6fb31a5e0cfc785415d57cdb692de11147e82e542963648',
    };
    const requalified = new Set(['titan', 'enceladus', 'rhea', 'dione', 'iapetus']);
    for (const [id, hash] of Object.entries(hashes))
      expect(
        createHash('sha256')
          .update(
            readFileSync(
              requalified.has(id)
                ? `data/raw-snapshots/p1-02b-legacy-orbits-2026-11-14/${id}-before.json`
                : `src/data/bodies/${id}.json`,
            ),
          )
          .digest('hex'),
        id,
      ).toBe(hash);
  });

  it('retains the fractional SAT480 TDB epoch and evaluates the secular Saturn pole there', () => {
    const moon = buildSaturnMoons().find((m) => m.id === 'saturn-s-2009-s2')!;
    expect(moon.orbit!.epochJdTdb).toBe(2454888.53);
    const pck = readFileSync(`${SATURN_ROOT}/pck00011.tpc`, 'utf8');
    const pole = saturnEpochPole(pck, moon.orbit!.epochJdTdb!);
    expect(pole.ra).toBeCloseTo(40.58570452895277, 10);
    expect(pole.dec).toBeCloseTo(83.53663383655031, 10);
    expect(moon.orbit!.framePoleRaDeg).toBe(pole.ra);
    expect(moon.orbit!.framePoleDecDeg).toBe(pole.dec);
    expect(() => saturnEpochPole(pck.replace('BODY699_POLE_DEC', 'REMOVED_POLE_DEC'), 2454888.53)).toThrow();
  });

  it('checks independent Horizons normals for common Laplace, Phoebe, prograde/retrograde and SAT480', () => {
    const cross = (a: number[], b: number[]) => [
      a[1]! * b[2]! - a[2]! * b[1]!,
      a[2]! * b[0]! - a[0]! * b[2]!,
      a[0]! * b[1]! - a[1]! * b[0]!,
    ];
    // Mean versus osculating plane errors are independently measured up to3.98deg
    // for Phoebe here. These test frame/signs, not positions or current ephemerides.
    for (const [id, code, jd, gate, sign] of [
      ['saturn-iau-10', '610', 2451545, 0.99999, 1],
      ['saturn-iau-9', '609', 2451545, 0.995, -1],
      ['saturn-iau-20', '620', 2451545, 0.999, 1],
      ['saturn-iau-19', '619', 2451545, 0.999, -1],
      ['saturn-s-2009-s2', '65304', 2454888.53, 0.999999, 1],
    ] as const) {
      const text = readFileSync(`${SATURN_ROOT}/${code}.txt`, 'utf8');
      expect(text).toMatch(/Center body name:\s+Saturn \(699\)/);
      expect(text).toMatch(new RegExp(`Target body name:.*\\(${code}\\)`));
      expect(text).toContain('GEOMETRIC cartesian states');
      expect(text).toMatch(/Reference frame\s*:\s*ICRF/);
      const cells = text.split('$$SOE')[1]!.trim().split('\n')[0]!.split(',');
      expect(Number(cells[0])).toBe(jd);
      const v = cells.slice(2, 8).map(Number);
      const n = cross(v.slice(0, 3), v.slice(3));
      const observed = [
        n[0]!,
        Math.cos(J2000_OBLIQUITY) * n[1]! + Math.sin(J2000_OBLIQUITY) * n[2]!,
        -Math.sin(J2000_OBLIQUITY) * n[1]! + Math.cos(J2000_OBLIQUITY) * n[2]!,
      ];
      const days = jd - 2451545;
      const p = objectRegistry.positionInEcliptic(id, days).position;
      const q = objectRegistry.positionInEcliptic(id, days + 0.00001).position;
      const predicted = cross([p.x, p.y, p.z], [q.x, q.y, q.z]);
      const dot =
        predicted.reduce((sum, value, i) => sum + value * observed[i]!, 0) /
        Math.hypot(...predicted) /
        Math.hypot(...observed);
      expect(dot, id).toBeGreaterThan(gate);
      expect(Math.sign(predicted[2]!), id).toBe(sign);
      expect(Math.sign(observed[2]!), id).toBe(sign);
    }
  });

  it('keeps S2009S1 explicitly orbitless, static, bounded and distinct from the SAT480 S2009S2', () => {
    const id = 'saturn-s-2009-s1',
      body = objectRegistry.require(id).body;
    expect(body.orbit).toBeNull();
    expect(body.physical.radiusKm).toBeNull();
    expect(body.todo.join(' ')).toContain('orbit');
    expect(isSchematicBody(id)).toBe(true);
    expect(isSchematicBody('saturn-s-2009-s2')).toBe(false);
    const p = coordinateMapper.prototypeLocalPosition(id, 0);
    expect(Object.values(p).every(Number.isFinite)).toBe(true);
    expect(coordinateMapper.prototypeLocalPosition(id, 1e6)).toEqual(p);
    expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(4 * coordinateMapper.prototypeRadius('saturn'), 12);
    // The visual pericentre floor clears oversized rings while retaining high e;
    // its apocentre envelope reaches188 units. S1 itself stays at just4 parent radii.
    expect(coordinateMapper.prototypeSystemRadius('saturn')).toBeLessThan(250);
    expect(Number.isFinite(coordinateMapper.prototypeWorldExtent())).toBe(true);
    // Other explicitly schematic dwarf moons retain their fixed placement as the clock advances.
    for (const moon of objectRegistry.all.filter((m) => m.kind === 'moon' && isSchematicBody(m.id))) {
      const position = coordinateMapper.prototypeLocalPosition(moon.id, 0);
      expect(Object.values(position).every(Number.isFinite)).toBe(true);
      expect(coordinateMapper.prototypeLocalPosition(moon.id, 10000)).toEqual(position);
    }
  });
});
