import samples from '@data/smallBodySamples.json';
import { positionAt } from '@data/ephemeris/kepler';
import { J2000_JD_TDB } from '@data/ephemeris/referenceFrame';
import { coordinateMapper } from './CoordinateMapper';

export const POPULATION_GROUPS = ['trojan', 'near-earth', 'centaur'] as const;
export type PopulationGroup = (typeof POPULATION_GROUPS)[number];
export const POPULATION_LABELS: Record<PopulationGroup, string> = {
  trojan: 'Троянцы Юпитера',
  'near-earth': 'Околоземные астероиды',
  centaur: 'Кентавры',
};
export const POPULATION_COLORS: Record<PopulationGroup, string> = {
  trojan: '#e6b67d',
  'near-earth': '#75d2d3',
  centaur: '#c5a9ee',
};
export const POPULATION_DISCLOSURE =
  'Цветные точки — ограниченные выборки JPL (первые 128 записей по SPK ID на 2026-10-29), не полный каталог или наблюдённая плотность. Размеры точек увеличены. Часть объектов выделена отдельными моделями. Кеплеровские орбиты, не положения на сегодня.';
export const populationSamples = samples;
/** Existing fixed heliocentric adapter; no fabricated annulus or Earth-centred belt. */
export function updatePopulationPositions(group: PopulationGroup, days: number, target: Float32Array): void {
  const rows = samples.find((s) => s.id === group)!.records;
  if (target.length !== rows.length * 3 || !Number.isFinite(days))
    throw new RangeError('Invalid population buffer/time');
  rows.forEach((record, i) => {
    const position = positionAt(record, days + J2000_JD_TDB - record.epochJdTdb);
    const scale =
      coordinateMapper.prototypeHeliocentricDistance(record.semiMajorAxisKm) / record.semiMajorAxisKm;
    target[i * 3] = position.x * scale;
    target[i * 3 + 1] = position.z * scale;
    target[i * 3 + 2] = position.y * scale;
  });
}
export function populationExtent(): number {
  return Math.max(
    ...samples.flatMap((s) =>
      s.records.map(
        (r) => coordinateMapper.prototypeHeliocentricDistance(r.semiMajorAxisKm) * (1 + r.eccentricity),
      ),
    ),
  );
}
