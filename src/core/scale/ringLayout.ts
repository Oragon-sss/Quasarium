import jupiter from '@data/bodies/jupiter.json';
import neptune from '@data/bodies/neptune.json';
import { jupiterRingBands, neptuneRingBands } from '@data/structures';

const jupiterRadius = jupiter.physical.radiusKm;
const neptuneRadius = neptune.physical.radiusKm;
/** Shared geometric contract for camera bounds, ring renderer and both shadow receivers.
 * Ratios use the mean-radius sphere drawn by the atlas, not an equatorial-radius ratio.
 * Tilts/azimuths are illustrative in the educational world, not an IAU pole transform.
 */
export const ringLayouts = {
  saturn: { inner: 1.3, outer: 2.25, extent: 2.4, tilt: -Math.PI / 2.7, azimuth: 0.2 },
  uranus: { inner: 1.68, outer: 2.0, extent: 2.4, tilt: -Math.PI / 2.7, azimuth: 0.2 },
  jupiter: {
    inner: 100000 / jupiterRadius,
    outer: 214200 / jupiterRadius,
    extent: 214200 / jupiterRadius + 0.15,
    tilt: -Math.PI / 2 + 0.055,
    azimuth: 0.2,
  },
  neptune: {
    inner: 41000 / neptuneRadius,
    outer: 62933 / neptuneRadius + 0.07,
    extent: 62933 / neptuneRadius + 0.22,
    tilt: -Math.PI / 2 + 0.49,
    azimuth: -0.3,
  },
} as const;
export type RingBodyId = keyof typeof ringLayouts;
export function hasRingModel(id: string): id is RingBodyId {
  return Object.hasOwn(ringLayouts, id);
}
export function ringCameraExtent(id: string): number {
  return hasRingModel(id) ? ringLayouts[id].extent : 1;
}
/** Centre/half-width; unknown widths stay zero here and only gain a disclosed screen-space line. */
export function ringBands(id: RingBodyId): Array<[number, number]> {
  if (id === 'jupiter')
    return jupiterRingBands.map((band) => [
      (band.innerKm + band.outerKm) / 2 / jupiterRadius,
      (band.outerKm - band.innerKm) / 2 / jupiterRadius,
    ]);
  if (id === 'neptune')
    return neptuneRingBands.map((band) => [
      band.radiusKm / neptuneRadius,
      (band.widthKm ?? 0) / 2 / neptuneRadius,
    ]);
  return [];
}
