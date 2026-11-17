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
import { coordinateMapper, isPrototypeBody } from '@core/scale/CoordinateMapper';
import { ATLAS_ROOT } from './routes';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { ringCameraExtent } from '@core/scale/ringLayout';
import { frameObject, NO_INSETS, type Insets, type Viewport } from '@core/camera/framing';
import {
  DEFAULT_VIEW,
  rotateView,
  wheelZoom,
  ZOOM_IN_EDGE,
  ZOOM_OUT_EDGE,
  DETAIL_MIN_ZOOM,
  type CameraView,
} from '@core/camera/gestures';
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
  continuous: boolean;
  viewportReady: boolean;
  autoFrame: boolean;
  paused: boolean;
  surfaceStyle: 'map' | 'illustrated';
  setSurfaceStyle(style: 'map' | 'illustrated'): void;
  setContinuousPrototype(enabled: boolean): void;
  setPaused(paused: boolean): void;
  scale: ScaleState;
  focusedId: BodyId | null;
  hoveredId: BodyId | null;
  /** A whole group pointed at in the navigation panel (`category:*` or `moons:*`). */
  hoveredGroup: string | null;
  isTransitioning: boolean;
  camera: CameraTarget;
  view: CameraView;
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
  setHoveredGroup(id: string | null): void;
  setRendererAttached(attached: boolean): void;
  navigate(next: ScaleState, focusedId: BodyId | null, preserveOrientation?: boolean): void;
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
  continuous = false,
): CameraTarget {
  if (continuous) {
    const overview = focusedId ? null : coordinateMapper.prototypeOverview();
    const p = focusedId ? coordinateMapper.prototypePosition(focusedId) : overview!.centre;
    const radius = !focusedId
      ? overview!.radius
      : level === 'PLANET_SYSTEM'
        ? coordinateMapper.prototypeSystemRadius(focusedId)
        : coordinateMapper.prototypeVisualRadius(focusedId);
    const framing = frameObject({ radius, fovDeg, viewport, insets, fill: 0.72 });
    return {
      lookAtX: p.x,
      lookAtY: p.y,
      lookAtZ: p.z,
      distance: framing.distance,
      offsetX: framing.offsetX,
      offsetY: framing.offsetY,
    };
  }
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
    radius = coordinateMapper.toSceneRadius(body.physical.radiusKm ?? 1, level) * ringCameraExtent(body.id);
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

function defaultView(continuous: boolean): CameraView {
  if (!continuous) return DEFAULT_VIEW;
  const p = coordinateMapper.prototypePosition('earth');
  // Start across the Sun–Earth line rather than looking down it: both bodies
  // remain distinguishable in the first overview, without changing their orbits.
  return { ...DEFAULT_VIEW, azimuth: Math.atan2(p.x, p.z) + Math.PI / 2 };
}

export const useEngineStore = create<EngineStore>((set, get) => ({
  continuous: false,
  viewportReady: false,
  autoFrame: true,
  paused: false,
  surfaceStyle: 'map',
  setSurfaceStyle(surfaceStyle) {
    if (surfaceStyle !== 'map' && surfaceStyle !== 'illustrated')
      throw new RangeError('Unknown surface style');
    set({ surfaceStyle });
  },
  setContinuousPrototype(continuous) {
    const s = get();
    set({
      continuous,
      surfaceStyle: 'map',
      viewportReady: false,
      autoFrame: true,
      scale: INITIAL_SCALE_STATE,
      focusedId: null,
      hoveredId: null,
      view: defaultView(continuous),
      isTransitioning: false,
      camera: computeCameraTarget('SOLAR_SYSTEM', null, s.viewport, s.insets, s.fovDeg, continuous),
    });
    clearWatchdog();
    resolvePending();
  },
  setPaused(paused) {
    set({ paused });
  },
  scale: INITIAL_SCALE_STATE,
  focusedId: null,
  hoveredId: null,
  hoveredGroup: null,
  isTransitioning: false,
  camera: computeCameraTarget('SOLAR_SYSTEM', null, initialViewport, NO_INSETS, DESKTOP_FOV),
  view: DEFAULT_VIEW,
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
      viewportReady: true,
      autoFrame: false,
      insets: nextInsets,
      fovDeg,
      // Reframing on resize is not a transition: the object should stay put
      // relative to the panels rather than sliding across the screen.
      camera:
        state.continuous && state.viewportReady && !state.autoFrame
          ? state.camera
          : computeCameraTarget(
              state.scale.level,
              state.focusedId,
              viewport,
              nextInsets,
              fovDeg,
              state.continuous,
            ),
    });
  },

  setHovered(id) {
    if (get().hoveredId === id) return;
    set({ hoveredId: id });
  },

  setHoveredGroup(id) {
    if (get().hoveredGroup === id) return;
    set({ hoveredGroup: id });
  },

  setRendererAttached(attached) {
    set({ hasRenderer: attached });
    // A renderer going away mid-transition would otherwise strand the promise.
    if (!attached) get().reportTransitionComplete();
  },

  navigate(next, focusedId, preserveOrientation = false) {
    const state = get();
    if (state.continuous && focusedId && !isPrototypeBody(focusedId)) return;

    const sameLevel = next.level === state.scale.level;
    const sameFocus = focusedId === state.focusedId;
    if (sameLevel && sameFocus && !state.continuous) return;

    const camera = computeCameraTarget(
      next.level,
      focusedId,
      state.viewport,
      state.insets,
      state.fovDeg,
      state.continuous,
    );
    const view = preserveOrientation ? { ...state.view, zoom: 1 } : defaultView(state.continuous);

    // With no renderer there is no journey to animate, so the move is instant
    // and the promise resolves immediately rather than waiting on nothing.
    if (!state.hasRenderer) {
      set({ scale: next, focusedId, isTransitioning: false, camera, view, autoFrame: true });
      resolvePending();
      return;
    }

    set({ scale: next, focusedId, isTransitioning: true, camera, view, autoFrame: true });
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
 * the scene goes through this facade, including event-level camera intentions.
 */
export const engine: EngineFacade = {
  rotateCamera(dx, dy) {
    const state = useEngineStore.getState();
    useEngineStore.setState({ view: rotateView(state.view, dx, dy), autoFrame: false });
  },

  resetCamera() {
    const s = useEngineStore.getState();
    useEngineStore.setState({
      view: defaultView(s.continuous),
      autoFrame: false,
      ...(s.continuous
        ? {
            camera: computeCameraTarget(s.scale.level, s.focusedId, s.viewport, s.insets, s.fovDeg, true),
          }
        : {}),
    });
  },

  zoomCamera(pixels, candidateId) {
    const state = useEngineStore.getState();
    if (state.continuous) {
      if (!Number.isFinite(pixels) || pixels === 0) return;
      if (state.isTransitioning) state.reportTransitionComplete();
      const id =
        pixels < 0 && candidateId && isPrototypeBody(candidateId)
          ? candidateId
          : (state.focusedId ?? (candidateId && isPrototypeBody(candidateId) ? candidateId : null));
      const min = id ? coordinateMapper.prototypeRadius(id) * 1.5 : 12;
      const max =
        computeCameraTarget('SOLAR_SYSTEM', null, state.viewport, state.insets, state.fovDeg, true).distance *
        1.8;
      const distance = Math.max(min, Math.min(max, state.camera.distance * wheelZoom(DEFAULT_VIEW, pixels)));
      // Routes describe the view only. They never recompose or resize the world.
      const body = id ? objectRegistry.require(id).body : null;
      const scale =
        !id || id === 'sun'
          ? INITIAL_SCALE_STATE
          : body?.kind === 'moon'
            ? fromPath([body.parentId!, id])
            : distance < coordinateMapper.prototypeSystemRadius(id) * 1.025
              ? fromPath([id, id])
              : fromPath([id]);
      const p = id ? coordinateMapper.prototypePosition(id) : null;
      useEngineStore.setState({
        focusedId: id,
        autoFrame: false,
        scale,
        view: { ...state.view, zoom: 1 },
        camera: { ...state.camera, distance, ...(p ? { lookAtX: p.x, lookAtY: p.y, lookAtZ: p.z } : {}) },
      });
      return;
    }
    // A wheel burst must not queue multiple scale changes while the camera travels.
    if (state.isTransitioning || !Number.isFinite(pixels) || pixels === 0) return;
    const zoom = wheelZoom(state.view, pixels);
    const { level, path } = state.scale;
    const focused = state.focusedId ? objectRegistry.get(state.focusedId)?.body : undefined;
    const candidate = candidateId ? objectRegistry.get(candidateId)?.body : undefined;
    let next: ScaleState | undefined;
    let id: BodyId | null = state.focusedId;

    if (pixels > 0 && zoom > ZOOM_OUT_EDGE) {
      if (level === 'SOLAR_SYSTEM' && focused?.kind === 'star') {
        next = INITIAL_SCALE_STATE;
        id = null;
      } else if (level !== 'SOLAR_SYSTEM') {
        next = zoomOutScale(state.scale);
        id = next.path.at(-1) ?? null;
        if (
          level === 'BODY_DETAIL' &&
          (focused?.kind === 'planet' || focused?.kind === 'dwarf_planet') &&
          objectRegistry.featuredMoons(focused.id).length === 0
        ) {
          next = INITIAL_SCALE_STATE;
          id = null;
        }
      }
    } else if (pixels < 0 && zoom < ZOOM_IN_EDGE) {
      if (level === 'SOLAR_SYSTEM' && focused?.kind !== 'star' && candidate) {
        id = candidate.id;
        if (candidate.kind === 'star') next = INITIAL_SCALE_STATE;
        else if (candidate.kind === 'planet' || candidate.kind === 'dwarf_planet') {
          next =
            objectRegistry.featuredMoons(candidate.id).length > 0
              ? fromPath([candidate.id])
              : fromPath([candidate.id, candidate.id]);
        }
      } else if (level === 'PLANET_SYSTEM' && focused) {
        const body =
          candidate && (candidate.id === focused.id || candidate.parentId === focused.id)
            ? candidate
            : focused;
        id = body.id;
        next = body.kind === 'moon' ? fromPath([path[0]!, body.id]) : fromPath([body.id, body.id]);
      }
    }
    if (next) {
      state.navigate(next, id, true);
      return;
    }
    useEngineStore.setState({
      view: {
        ...state.view,
        zoom: Math.max(
          level === 'BODY_DETAIL' ? DETAIL_MIN_ZOOM : ZOOM_IN_EDGE,
          Math.min(ZOOM_OUT_EDGE, zoom),
        ),
      },
    });
  },

  async selectBody(id: BodyId) {
    const state = useEngineStore.getState();
    const body = objectRegistry.require(id).body;
    if (state.continuous && !isPrototypeBody(id))
      throw new RangeError('Body is not active in this prototype');
    state.setHovered(null);
    if (body.kind === 'star') {
      if (state.continuous) {
        state.navigate(INITIAL_SCALE_STATE, id);
        await whenSettled();
      } else {
        await engine.resetView();
        await engine.focusObject(id);
      }
    } else if (state.continuous || body.kind === 'moon') await engine.enterBodyDetail(id);
    else await engine.enterPlanetSystem(id);
  },

  async focusObject(id: BodyId) {
    if (useEngineStore.getState().continuous && !isPrototypeBody(id))
      throw new RangeError('Body is not active in this prototype');
    if (!objectRegistry.has(id)) throw new Error(`cannot focus unknown body "${id}"`);

    const { scale } = useEngineStore.getState();
    // Focusing does not change level; it only points the camera at something.
    useEngineStore.getState().navigate(scale, id);
    await whenSettled();
  },

  async enterPlanetSystem(id: BodyId) {
    if (useEngineStore.getState().continuous && !isPrototypeBody(id))
      throw new RangeError('Body is not active in this prototype');
    if (!objectRegistry.has(id)) throw new Error(`cannot enter unknown body "${id}"`);

    const next = enterScale(INITIAL_SCALE_STATE, id);
    useEngineStore.getState().navigate(next, id);
    await whenSettled();
  },

  async enterBodyDetail(id: BodyId) {
    if (useEngineStore.getState().continuous && !isPrototypeBody(id))
      throw new RangeError('Body is not active in this prototype');
    const entry = objectRegistry.get(id);
    if (!entry) throw new Error(`cannot enter unknown body "${id}"`);

    // The path comes from the catalogue, so entering a moon directly from a
    // search result works exactly like arriving at it by zooming in.
    if (entry.body.kind === 'star') throw new Error('Stars use focusObject, not body detail');
    const next = entry.body.parentId === 'sun' ? fromPath([id, id]) : fromRoute(`/${entry.path.join('/')}`);
    useEngineStore.getState().navigate(next, id);
    await whenSettled();
  },

  async zoomOut() {
    const s = useEngineStore.getState();
    if (s.continuous && s.focusedId === 'sun') {
      s.navigate(INITIAL_SCALE_STATE, null);
      await whenSettled();
      return;
    }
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
  const s = useEngineStore.getState();
  if (s.continuous && s.focusedId === 'sun') return '/sun';
  const route = toRoute(s.scale);
  // `/` is the site's home page; the atlas overview lives at /atlas.
  return route === '/' ? ATLAS_ROOT : route;
}

/** Restores state from a route, ignoring segments that name no known body. */
export function applyRoute(address: string): void {
  // /atlas and /atlas/<body> are the same as / and /<body> inside the atlas.
  const route = address.replace(/^\/atlas(?=\/|$)/, '') || '/';
  const s = useEngineStore.getState();
  if (s.continuous && route.replace(/\/$/, '') === '/sun') {
    s.navigate(INITIAL_SCALE_STATE, 'sun');
    return;
  }
  const parsed = fromRoute(route);
  const known = parsed.path.filter((id) => objectRegistry.has(id));
  if (s.continuous && known.some((id) => !isPrototypeBody(id))) {
    s.navigate(INITIAL_SCALE_STATE, null);
    return;
  }
  if (
    known.length === 2 &&
    known[0] !== known[1] &&
    objectRegistry.require(known[1]!).body.parentId !== known[0]
  ) {
    s.navigate(INITIAL_SCALE_STATE, null);
    return;
  }
  if (known.length === 1 && objectRegistry.require(known[0]!).body.kind === 'moon') {
    const entry = objectRegistry.require(known[0]!);
    s.navigate(fromPath(entry.path), entry.body.id);
    return;
  }
  if (
    known.length === 2 &&
    known[0] === known[1] &&
    objectRegistry.require(known[0]!).body.parentId !== 'sun'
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
