/**
 * The single place where scientific reality is turned into something watchable.
 *
 * Nothing else in the codebase is allowed to scale a distance or a radius
 * (docs/adr/0001). Data stays in real kilometres; only this module distorts,
 * and it reports exactly how much it distorted so the interface can say so.
 *
 * Why distortion is unavoidable: drawn to scale, the Solar System is almost
 * entirely emptiness. Earth would be a fraction of a pixel and the space
 * between Jupiter and Saturn would be several screens of nothing. An atlas
 * where nothing is visible is not an atlas. The honest answer is not to refuse
 * to compress — it is to compress deliberately and then admit it.
 */

import type { ScaleLevel } from './scaleLevel';

export interface ScientificPosition {
  /** Kilometres from the origin of the current level (the Sun, or the parent planet). */
  x: number;
  y: number;
  z: number;
}

export interface ScenePosition {
  x: number;
  y: number;
  z: number;
}

/**
 * How one scale level maps reality onto the scene.
 *
 * Distances follow a power law rather than a straight division: `d^exponent`
 * pulls the far objects in much harder than the near ones, which is what makes
 * Mercury and Neptune fit the same frame while keeping their order and their
 * relative spacing recognisable. An exponent of 1 would mean no distortion.
 */
export interface LevelConfig {
  /** Exponent applied to distance. 1 = true to scale. */
  distanceExponent: number;
  /** Exponent applied to radius. 1 = true to scale. */
  radiusExponent: number;
  /** Scene units for the outermost object of this level. */
  targetExtent: number;
  /** Real distance, km, that maps onto `targetExtent`. */
  referenceDistanceKm: number;
  /** Real radius, km, that maps onto `referenceRadiusScene`. */
  referenceRadiusKm: number;
  referenceRadiusScene: number;
  /** Nothing is drawn smaller than this, or small moons become unclickable. */
  minSceneRadius: number;
  /**
   * When set, every body is drawn at exactly this radius.
   *
   * Only meaningful where a single body fills the frame: with nothing else on
   * screen there is no relative size to preserve, and normalising avoids a
   * 438:1 spread between Deimos and Ganymede pushing the camera outside the
   * far plane.
   */
  fixedSceneRadius?: number;
}

/**
 * Starting values, chosen so that each level frames its contents comfortably.
 * They are presentation parameters, not measurements, and may be tuned freely
 * as long as `getDistortion` keeps telling the truth about them.
 */
export const LEVEL_CONFIGS: Record<ScaleLevel, LevelConfig> = {
  // Mercury at 0.39 au to Neptune at 30 au is a 77:1 span, and the Sun is 285
  // times Mercury's radius. Two constraints pin these numbers down:
  //   - Mercury's orbit must clear the Sun's drawn surface, or the innermost
  //     planet ends up inside the star;
  //   - no planet may fall below a few pixels, or the system reads as empty.
  // Exponent 0.45 gives orbits from 14 to 100 units against a Sun of 8.
  SOLAR_SYSTEM: {
    distanceExponent: 0.45,
    radiusExponent: 0.4,
    targetExtent: 100,
    referenceDistanceKm: 4.5e9, // Neptune's semi-major axis, roughly
    referenceRadiusKm: 696000, // the Sun
    referenceRadiusScene: 8,
    minSceneRadius: 1.1,
  },
  // Within one planetary system the real span is already modest, so the
  // compression is gentle: the point here is to keep the moons distinguishable.
  PLANET_SYSTEM: {
    distanceExponent: 0.8,
    radiusExponent: 0.6,
    targetExtent: 40,
    referenceDistanceKm: 2e6,
    referenceRadiusKm: 70000,
    referenceRadiusScene: 4,
    minSceneRadius: 0.25,
  },
  // One body, filling the frame. Nothing is compared to anything, so nothing
  // is distorted — this is the only level that is honest by construction.
  BODY_DETAIL: {
    distanceExponent: 1,
    radiusExponent: 1,
    targetExtent: 3,
    referenceDistanceKm: 1,
    referenceRadiusKm: 1,
    referenceRadiusScene: 1,
    minSceneRadius: 1,
    fixedSceneRadius: 1,
  },
};

export interface Distortion {
  /** True when this level does not draw things to scale. */
  isDistorted: boolean;
  /** True when only one body is on screen, so there is nothing to distort. */
  isSingleBody: boolean;
  distanceExponent: number;
  radiusExponent: number;
  /** How much farther things look, relative to true scale, at the reference distance. */
  distanceFactorAtReference: number;
  /** How much bigger small bodies look, relative to true scale. */
  sizeFactorAtReference: number;
  /** Ready-made sentence for the interface. */
  description: string;
}

export class CoordinateMapper {
  private readonly configs: Record<ScaleLevel, LevelConfig>;

  constructor(configs: Record<ScaleLevel, LevelConfig> = LEVEL_CONFIGS) {
    this.configs = configs;
  }

  config(level: ScaleLevel): LevelConfig {
    return this.configs[level];
  }

  /** Converts a distance in kilometres to scene units. */
  toSceneDistance(distanceKm: number, level: ScaleLevel): number {
    if (distanceKm < 0) throw new RangeError(`distance must be non-negative, received ${distanceKm}`);
    if (distanceKm === 0) return 0;

    const { distanceExponent, targetExtent, referenceDistanceKm } = this.configs[level];
    const normalised = distanceKm / referenceDistanceKm;
    return Math.pow(normalised, distanceExponent) * targetExtent;
  }

  /** Inverse of `toSceneDistance`, for showing the real distance behind a scene position. */
  toScientificDistance(sceneDistance: number, level: ScaleLevel): number {
    if (sceneDistance < 0) throw new RangeError(`distance must be non-negative, received ${sceneDistance}`);
    if (sceneDistance === 0) return 0;

    const { distanceExponent, targetExtent, referenceDistanceKm } = this.configs[level];
    return Math.pow(sceneDistance / targetExtent, 1 / distanceExponent) * referenceDistanceKm;
  }

  /**
   * Converts a position in kilometres to scene units.
   *
   * Direction is preserved exactly; only the magnitude is compressed. A body's
   * bearing from the Sun is therefore always true, even when its distance is not.
   */
  toScene(position: ScientificPosition, level: ScaleLevel): ScenePosition {
    const magnitude = Math.hypot(position.x, position.y, position.z);
    if (magnitude === 0) return { x: 0, y: 0, z: 0 };

    const scaled = this.toSceneDistance(magnitude, level) / magnitude;
    return { x: position.x * scaled, y: position.y * scaled, z: position.z * scaled };
  }

  /** Inverse of `toScene`. */
  toScientific(position: ScenePosition, level: ScaleLevel): ScientificPosition {
    const magnitude = Math.hypot(position.x, position.y, position.z);
    if (magnitude === 0) return { x: 0, y: 0, z: 0 };

    const scaled = this.toScientificDistance(magnitude, level) / magnitude;
    return { x: position.x * scaled, y: position.y * scaled, z: position.z * scaled };
  }

  /** Converts a body radius to scene units, never below the level's minimum. */
  toSceneRadius(radiusKm: number, level: ScaleLevel): number {
    if (radiusKm <= 0) throw new RangeError(`radius must be positive, received ${radiusKm}`);

    const config = this.configs[level];
    if (config.fixedSceneRadius !== undefined) return config.fixedSceneRadius;

    const { radiusExponent, referenceRadiusKm, referenceRadiusScene, minSceneRadius } = config;
    const normalised = radiusKm / referenceRadiusKm;
    const scaled = Math.pow(normalised, radiusExponent) * referenceRadiusScene;

    return Math.max(scaled, minSceneRadius);
  }

  /**
   * Honest account of what this level does to reality.
   *
   * The interface is required to show `description` wherever a distorted view
   * is on screen (docs/08-accessibility.md, section 5). A reader who draws
   * conclusions about real space from this atlas must not be misled by it.
   */
  getDistortion(level: ScaleLevel): Distortion {
    const config = this.configs[level];
    const isDistorted = config.distanceExponent !== 1 || config.radiusExponent !== 1;

    // Compare a body at a tenth of the reference distance against how far it
    // would sit if distances were linear: that ratio is what a reader sees.
    const probeFraction = 0.1;
    const linear = probeFraction * config.targetExtent;
    const actual = Math.pow(probeFraction, config.distanceExponent) * config.targetExtent;
    const distanceFactorAtReference = actual / linear;

    const radiusProbe = 0.01; // a small moon against a large primary
    const linearRadius = radiusProbe * config.referenceRadiusScene;
    const actualRadius = Math.pow(radiusProbe, config.radiusExponent) * config.referenceRadiusScene;
    const sizeFactorAtReference = actualRadius / linearRadius;

    return {
      isDistorted,
      isSingleBody: config.fixedSceneRadius !== undefined,
      distanceExponent: config.distanceExponent,
      radiusExponent: config.radiusExponent,
      distanceFactorAtReference,
      sizeFactorAtReference,
      description: describeDistortion(
        isDistorted,
        config.fixedSceneRadius !== undefined,
        distanceFactorAtReference,
        sizeFactorAtReference,
      ),
    };
  }
}

/** Wording shown to the reader. Kept here so every surface says the same thing. */
export function describeDistortion(
  isDistorted: boolean,
  isSingleBody: boolean,
  distanceFactor: number,
  sizeFactor: number,
): string {
  if (isSingleBody) {
    return 'В кадре одно тело: сравнивать не с чем, поэтому масштаб не искажён.';
  }

  if (!isDistorted) {
    return 'Размеры и расстояния показаны в реальном масштабе.';
  }

  return (
    `Расстояния сжаты примерно в ${distanceFactor.toFixed(1)} раза, ` +
    `а небольшие тела увеличены примерно в ${sizeFactor.toFixed(0)} раз — ` +
    'иначе они были бы неразличимы. Реальные значения указаны в карточке объекта.'
  );
}

/** Shared instance. A different configuration can still be constructed for tests. */
export const coordinateMapper = new CoordinateMapper();
