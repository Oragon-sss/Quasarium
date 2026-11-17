import { isRetired } from '../../../scripts/retired-bodies';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  buildNeptuneMoons,
  neptuneEpochPole,
  neptuneVectorNumbers,
  tdbCalendarJd,
  NEPTUNE_ROOT,
} from '../../../scripts/neptune-moons';
import { objectRegistry, ObjectRegistry } from '@core/engine/ObjectRegistry';
import { J2000_OBLIQUITY } from '@data/ephemeris/referenceFrame';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { applyLaterLayers } from '../../../scripts/later-layers';

describe('E5-C2 Neptune family', () => {
  it('ships exactly16 reproducible Neptune identities within180 moons, with no invented radii/spin', () => {
    const moons = buildNeptuneMoons();
    expect(
      objectRegistry
        .featuredMoons('neptune')
        .map((b) => b.id)
        .sort(),
    ).toEqual(
      moons
        .filter((b) => !isRetired(b.id))
        .map((b) => b.id)
        .sort(),
    );
    expect(moons).toHaveLength(16);
    for (const b of moons.filter((b) => !isRetired(b.id)))
      expect(objectRegistry.require(b.id).body).toEqual(applyLaterLayers(b));
    expect(objectRegistry.featuredMoons('neptune')).toHaveLength(3);
    expect(moons.filter((b) => b.physical.radiusKm === null)).toHaveLength(8);
    for (const b of moons.filter((b) => b.id !== 'triton')) expect(b.physical.rotationPeriodHours).toBeNull();
    const before = JSON.parse(readFileSync(`${NEPTUNE_ROOT}/triton-before.json`, 'utf8'));
    expect(moons.find((b) => b.id === 'triton')!.physical).toEqual(before.physical);
  });
  it('preserves both source epochs and evaluates the PCK pole at J2000', () => {
    expect(tdbCalendarJd('2000-01-01.5')).toBe(2451545);
    expect(tdbCalendarJd('2020-01-01.0')).toBe(2458849.5);
    const pole = neptuneEpochPole(readFileSync(`${NEPTUNE_ROOT}/pck00011.tpc`, 'utf8'));
    expect(pole.ra).toBeCloseTo(299.3337389588, 9);
    expect(pole.dec).toBeCloseTo(42.9503590218, 9);
    const moons = buildNeptuneMoons();
    expect(moons.filter((b) => b.orbit!.epochJdTdb === 2451545)).toHaveLength(8);
    expect(moons.filter((b) => b.orbit!.epochJdTdb === 2458849.5)).toHaveLength(8);
  });
  it('matches independent oriented Horizons planes without pretending mean positions are ephemerides', () => {
    // The whole generated family, including moons removed from the atlas (ADR-0008).
    const familyRegistry = new ObjectRegistry([
      ...objectRegistry.all.filter((b) => b.parentId !== 'neptune'),
      ...buildNeptuneMoons().map((b) => applyLaterLayers(b)),
    ]);
    const cross = (a: number[], b: number[]) => [
      a[1]! * b[2]! - a[2]! * b[1]!,
      a[2]! * b[0]! - a[0]! * b[2]!,
      a[0]! * b[1]! - a[1]! * b[0]!,
    ];
    for (const [id, code, epoch, toleranceDeg] of [
      ['triton', '801', 0, 0.2],
      ['neptune-iau-3', '803', 0, 0.2],
      ['neptune-iau-2', '802', 7304.5, 0.2],
      ['neptune-iau-10', '810', 7304.5, 15],
    ] as const) {
      const v = neptuneVectorNumbers(code);
      const n = cross(v.slice(0, 3), v.slice(3));
      const observed = [
        n[0]!,
        Math.cos(J2000_OBLIQUITY) * n[1]! + Math.sin(J2000_OBLIQUITY) * n[2]!,
        -Math.sin(J2000_OBLIQUITY) * n[1]! + Math.cos(J2000_OBLIQUITY) * n[2]!,
      ];
      const p = familyRegistry.positionInEcliptic(id, epoch).position;
      const q = familyRegistry.positionInEcliptic(id, epoch + 0.00001).position;
      const predicted = cross([p.x, p.y, p.z], [q.x, q.y, q.z]);
      const cosine =
        predicted.reduce((s, x, i) => s + x * observed[i]!, 0) /
        Math.hypot(...predicted) /
        Math.hypot(...observed);
      expect(cosine, id).toBeGreaterThan(Math.cos((toleranceDeg * Math.PI) / 180));
    }
  });
  it('compresses extreme orbits monotonically, keeps every pericentre outside Neptune, and uses explicit visual minima', () => {
    const moons = objectRegistry
      .featuredMoons('neptune')
      .sort((a, b) => a.orbit!.semiMajorAxisKm! - b.orbit!.semiMajorAxisKm!);
    const radii = moons.map((b) => coordinateMapper.prototypeOrbitRadius(b.id));
    for (let i = 1; i < radii.length; i++) expect(radii[i]).toBeGreaterThan(radii[i - 1]!);
    for (const b of moons) {
      expect(coordinateMapper.prototypeOrbitRadius(b.id) * (1 - b.orbit!.eccentricity!)).toBeGreaterThan(
        coordinateMapper.prototypeRadius('neptune'),
      );
      if (b.physical.radiusKm === null) expect(coordinateMapper.prototypeRadius(b.id)).toBe(0.08);
    }
    expect(coordinateMapper.prototypeSystemRadius('neptune')).toBeLessThan(65);
  });
});
