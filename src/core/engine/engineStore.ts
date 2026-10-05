/**
 * The engine's state, and the facade the UI talks to.
 *
 * Two rules shape this file:
 *
 *  1. The UI never moves the camera. It calls `enterPlanetSystem` and the
 *     engine decides where the camera goes (docs/04-architecture.md).
 *  2. Nothing here updates per frame. The store holds the *target* camera; the
 *     scene damps toward it inside useFrame without touching React state.
 *     That is what keeps `setState` out of the frame loop.
 *
 * Navigation methods are idempotent: calling one mid-flight retargets the
 * transition already running instead of queueing a second one.
 */

import { create } from 'zustand';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { frameObject, NO_INSETS, type Insets, type Viewport } from '@core/camera/framing';
import {
  enter as enterScale,
  fromRoute,
  fromPath,
  INITIAL_SCALE_STATE,
  toRoute,
  zoomOut as zoomOutScale,
  type BodyId,
  type ScaleLevel,
  type ScaleState,
} from '@core/scale/scaleLevel';
import type { EngineFacade, EngineState, Unsubscribe } from '@core/engine/EngineFacade';

/** Where the camera is heading. The scene eases toward this, never jumps to it. */
export interface CameraTarget {
  /** Look-at point, in scene units. */
  lookAtX: number;
  lookAtY: number;
  lookAtZ: number;
  distance: number;
  /** Lateral shift that keeps the object clear of the panels. */
  offsetX: number;
  offsetY: number;
}

interface EngineStore {
  scale: ScaleState;
  focusedId: BodyId | null;
  hoveredId: BodyId | null;
  isTransitioning: boolean;
  camera: CameraTarget;
  viewport: Viewport;
  insets: Insets;
  fovDeg: number;

  /**
   * Whether a renderer is driving the camera.
   *
   * Without one — WebGL unavailable, or the 2D fallback in use — nothing will
   * ever report a transition as finished, so navigation must complete on the
   * spot instead of awaiting a frame loop that does not exist.
   */
  hasRenderer: boolean;

  setViewport(viewport: Viewport, insets?: Insets): void;
  setHovered(id: BodyId | null): void;
  setRendererAttached(attached: boolean): void;
  navigate(next: ScaleState, focusedId: BodyId | null): void;
  /** Called by the scene once the camera has settled. */
  reportTransitionComplete(): void;
}

/** Upper bound on a transition. A stalled frame loop must not wedge the interface. */
const TRANSITION_WATCHDOG_MS = 4000;

const DESKTOP_FOV = 45;
const MOBILE_FOV = 50;
const MOBILE_BREAKPOINT = 768;

/** Promises handed out by the facade, resolved when the camera settles. */
let pendingResolvers: Array<() => void> = [];

function resolvePending(): void {
  const resolvers = pendingResolvers;
  pendingResolvers = [];
  for (const resolve of resolvers) resolve();
}

let watchdog: ReturnType<typeof setTimeout> | null = null;

function clearWatchdog(): void {
  if (watchdog !== null) {
    clearTimeout(watchdog);
    watchdog = null;
  }
}

/** Ends a transition that the scene never reported as finished. */
function armWatchdog(): void {
  clearWatchdog();
  watchdog = setTimeout(() => {
    watchdog = null;
    useEngineStore.setState({ isTransitioning: false });
    resolvePending();
  }, TRANSITION_WATCHDOG_MS);
}

/**
 * Camera target for a level and a focus.
 *
 * At SOLAR_SYSTEM the camera frames the whole system; deeper in it frames the
 * focused body, with enough room for its moons at PLANET_SYSTEM.
 */
function computeCameraTarget(
  level: ScaleLevel,
  focusedId: BodyId | null,
  viewport: Viewport,
  insets: Insets,
  fovDeg: number,
): CameraTarget {
  const config = coordinateMapper.config(level);

  let radius: number;

  if (level === 'SOLAR_SYSTEM' && focusedId === objectRegistry.root.id) {
    radius = coordinateMapper.toSceneRadius(objectRegistry.root.physical.radiusKm ?? 1, level);
  } else if (level === 'SOLAR_SYSTEM' || focusedId === null) {
    // Frame the whole system, not the Sun: the outermost orbit is what has to fit.
    radius = config.targetExtent;
  } else if (level === 'PLANET_SYSTEM') {
    const moons = objectRegistry.featuredMoons(focusedId);
    const farthestKm = moons.reduce((max, moon) => Math.max(max, moon.orbit?.semiMajorAxisKm ?? 0), 0);
    radius =
      farthestKm > 0
        ? coordinateMapper.toSceneDistance(farthestKm, level) * 1.15
        : coordinateMapper.toSceneRadius(
            objectRegistry.require(focusedId).body.physical.radiusKm ?? 1,
            level,
          ) * 3;
  } else {
    const body = objectRegistry.require(focusedId).body;
    radius =
      coordinateMapper.toSceneRadius(body.physical.radiusKm ?? 1, level) *
      (body.id === 'saturn' || body.id === 'uranus' ? 2.4 : 1);
  }

  const framing = frameObject({ radius, fovDeg, viewport, insets, fill: 0.62 });

  return {
    // Deeper levels re-centre on the focused body, so it always sits at the origin.
    lookAtX: 0,
    lookAtY: 0,
    lookAtZ: 0,
    distance: framing.distance,
    offsetX: framing.offsetX,
    offsetY: framing.offsetY,
  };
}

function fovFor(viewport: Viewport): number {
  return viewport.width < MOBILE_BREAKPOINT ? MOBILE_FOV : DESKTOP_FOV;
}

const initialViewport: Viewport = { width: 1280, height: 800 };

export const useEngineStore = create<EngineStore>((set, get) => ({
  scale: INITIAL_SCALE_STATE,
  focusedId: null,
  hoveredId: null,
  isTransitioning: false,
  camera: computeCameraTarget('SOLAR_SYSTEM', null, initialViewport, NO_INSETS, DESKTOP_FOV),
  viewport: initialViewport,
  insets: NO_INSETS,
  fovDeg: DESKTOP_FOV,
  hasRenderer: false,

  setViewport(viewport, insets) {
    const state = get();
    const nextInsets = insets ?? state.insets;
    const fovDeg = fovFor(viewport);

    set({
      viewport,
      insets: nextInsets,
      fovDeg,
      // Reframing on resize is not a transition: the object should stay put
      // relative to the panels rather than sliding across the screen.
      camera: computeCameraTarget(state.scale.level, state.focusedId, viewport, nextInsets, fovDeg),
    });
  },

  setHovered(id) {
    if (get().hoveredId === id) return;
    set({ hoveredId: id });
  },

  setRendererAttached(attached) {
    set({ hasRenderer: attached });
    // A renderer going away mid-transition would otherwise strand the promise.
    if (!attached) get().reportTransitionComplete();
  },

  navigate(next, focusedId) {
    const state = get();

    const sameLevel = next.level === state.scale.level;
    const sameFocus = focusedId === state.focusedId;
    if (sameLevel && sameFocus) return;

    const camera = computeCameraTarget(next.level, focusedId, state.viewport, state.insets, state.fovDeg);

    // With no renderer there is no journey to animate, so the move is instant
    // and the promise resolves immediately rather than waiting on nothing.
    if (!state.hasRenderer) {
      set({ scale: next, focusedId, isTransitioning: false, camera });
      resolvePending();
      return;
    }

    set({ scale: next, focusedId, isTransitioning: true, camera });
    armWatchdog();
  },

  reportTransitionComplete() {
    clearWatchdog();
    if (!get().isTransitioning) {
      resolvePending();
      return;
    }
    set({ isTransitioning: false });
    resolvePending();
  },
}));

/** Resolves once the camera has settled, or immediately if it is already still. */
function whenSettled(): Promise<void> {
  if (!useEngineStore.getState().isTransitioning) return Promise.resolve();
  return new Promise<void>((resolve) => {
    pendingResolvers.push(resolve);
  });
}

function snapshot(state = useEngineStore.getState()): EngineState {
  return {
    level: state.scale.level,
    path: state.scale.path,
    focusedId: state.focusedId,
    hoveredId: state.hoveredId,
    isTransitioning: state.isTransitioning,
  };
}

/**
 * The engine as the UI sees it. Everything the interface is allowed to do to
 * the scene goes through these seven methods.
 */
export const engine: EngineFacade = {
  async focusObject(id: BodyId) {
    if (!objectRegistry.has(id)) throw new Error(`cannot focus unknown body "${id}"`);

    const { scale } = useEngineStore.getState();
    // Focusing does not change level; it only points the camera at something.
    useEngineStore.getState().navigate(scale, id);
    await whenSettled();
  },

  async enterPlanetSystem(id: BodyId) {
    if (!objectRegistry.has(id)) throw new Error(`cannot enter unknown body "${id}"`);

    const next = enterScale(INITIAL_SCALE_STATE, id);
    useEngineStore.getState().navigate(next, id);
    await whenSettled();
  },

  async enterBodyDetail(id: BodyId) {
    const entry = objectRegistry.get(id);
    if (!entry) throw new Error(`cannot enter unknown body "${id}"`);

    // The path comes from the catalogue, so entering a moon directly from a
    // search result works exactly like arriving at it by zooming in.
    if (entry.body.kind === 'star') throw new Error('Stars use focusObject, not body detail');
    const next = entry.body.kind === 'planet' ? fromPath([id, id]) : fromRoute(`/${entry.path.join('/')}`);
    useEngineStore.getState().navigate(next, id);
    await whenSettled();
  },

  async zoomOut() {
    const { scale } = useEngineStore.getState();
    const next = zoomOutScale(scale);
    if (next === scale) return; // already at the top: a no-op, not an error

    const focusedId = next.path.length > 0 ? (next.path[next.path.length - 1] ?? null) : null;
    useEngineStore.getState().navigate(next, focusedId);
    await whenSettled();
  },

  async resetView() {
    useEngineStore.getState().navigate(INITIAL_SCALE_STATE, null);
    await whenSettled();
  },

  getState: () => snapshot(),

  subscribe(listener: (state: EngineState) => void): Unsubscribe {
    return useEngineStore.subscribe((state) => listener(snapshot(state)));
  },
};

/** Current route for the address bar, e.g. '/jupiter/europa'. */
export function currentRoute(): string {
  return toRoute(useEngineStore.getState().scale);
}

/** Restores state from a route, ignoring segments that name no known body. */
export function applyRoute(route: string): void {
  const parsed = fromRoute(route);
  const known = parsed.path.filter((id) => objectRegistry.has(id));
  if (
    known.length === 2 &&
    known[0] === known[1] &&
    objectRegistry.require(known[0]!).body.kind !== 'planet'
  ) {
    const entry = objectRegistry.require(known[0]!);
    const next = fromRoute(`/${entry.path.join('/')}`);
    useEngineStore.getState().navigate(next, entry.body.id === objectRegistry.root.id ? null : entry.body.id);
    return;
  }
  const next = fromRoute(`/${known.join('/')}`);
  const focusedId = next.path.length > 0 ? (next.path[next.path.length - 1] ?? null) : null;

  useEngineStore.getState().navigate(next, focusedId);
}
