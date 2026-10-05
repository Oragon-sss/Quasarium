/**
 * The three navigation scales of Quasarium and the transitions between them.
 *
 * This module is deliberately pure: no Three.js, no React, no camera. It is the
 * vocabulary that the rest of the engine agrees on, and it is the seed of the
 * scale state machine built in O-004.
 *
 * Red line (docs/01-master-brief.md): there are exactly three scales, and they
 * are not to be extended without the Product Director's approval.
 */

export const SCALE_LEVELS = ['SOLAR_SYSTEM', 'PLANET_SYSTEM', 'BODY_DETAIL'] as const;

export type ScaleLevel = (typeof SCALE_LEVELS)[number];

/** Stable slug of a celestial body, e.g. 'earth', 'jupiter', 'europa'. */
export type BodyId = string;

/**
 * The path from the root of the system to whatever the user is looking at.
 * Its length determines the scale level, which is why the two can never
 * disagree with each other.
 *
 *   []                        -> SOLAR_SYSTEM
 *   ['jupiter']               -> PLANET_SYSTEM
 *   ['jupiter', 'europa']     -> BODY_DETAIL
 *   ['jupiter', 'jupiter']    -> BODY_DETAIL of the planet itself
 * The repeated ID is an inspection step, not a physical child relationship.
 * Its public URL is /jupiter/detail; exactly three scales remain.
 */
export type NavigationPath = readonly BodyId[];

export interface ScaleState {
  readonly level: ScaleLevel;
  readonly path: NavigationPath;
}

export const INITIAL_SCALE_STATE: ScaleState = Object.freeze({
  level: 'SOLAR_SYSTEM',
  path: Object.freeze([]) as NavigationPath,
});

/** Derives the level from the path, so the two cannot drift apart. */
export function levelForPath(path: NavigationPath): ScaleLevel {
  if (path.length === 0) return 'SOLAR_SYSTEM';
  if (path.length === 1) return 'PLANET_SYSTEM';
  return 'BODY_DETAIL';
}

/** Descends one level toward the given body. At BODY_DETAIL there is nowhere deeper to go. */
export function enter(state: ScaleState, id: BodyId): ScaleState {
  if (state.level === 'BODY_DETAIL') return state;

  const path: NavigationPath = [...state.path, id];
  return { level: levelForPath(path), path };
}

/**
 * Ascends exactly one level. At SOLAR_SYSTEM this is a no-op rather than an
 * error: the user pressing Escape at the top should not be punished for it.
 */
export function zoomOut(state: ScaleState): ScaleState {
  if (state.path.length === 0) return state;

  const path: NavigationPath = state.path.slice(0, -1);
  return { level: levelForPath(path), path };
}

/** Returns to the top of the system. */
export function reset(): ScaleState {
  return INITIAL_SCALE_STATE;
}

/** Builds a state from a path, e.g. when restoring from a URL. */
export function fromPath(path: NavigationPath): ScaleState {
  const trimmed = path.slice(0, 2);
  return { level: levelForPath(trimmed), path: trimmed };
}

/** The URL representation of a state: '/', '/jupiter', '/jupiter/europa'. */
export function toRoute(state: ScaleState): string {
  if (state.path.length === 2 && state.path[0] === state.path[1]) return `/${state.path[0]}/detail`;
  return `/${state.path.join('/')}`;
}

/** Parses a URL path back into a state. Unknown extra segments are ignored, not fatal. */
export function fromRoute(route: string): ScaleState {
  const segments = route.split('/').filter((segment) => segment.length > 0);
  if (segments[0] && segments[1] === 'detail') return fromPath([segments[0], segments[0]]);
  return fromPath(segments);
}
