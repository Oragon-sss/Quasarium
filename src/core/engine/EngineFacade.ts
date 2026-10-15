/**
 * The only public entry point from the UI into the engine.
 *
 * The UI never moves the camera and never touches Three.js objects directly.
 * That constraint is what lets Kimi rebuild panels, buttons and transitions
 * freely while the scale state machine underneath stays intact — and lets the
 * engine internals change without breaking the UI.
 *
 * Implementation lands in O-004. This file fixes the contract now, so both
 * sides can be built against it in parallel.
 */

import type { BodyId, NavigationPath, ScaleLevel } from '@core/scale/scaleLevel';

export type Unsubscribe = () => void;

export interface EngineState {
  readonly level: ScaleLevel;
  readonly path: NavigationPath;
  readonly focusedId: BodyId | null;
  readonly hoveredId: BodyId | null;
  /** True while a camera transition is running. */
  readonly isTransitioning: boolean;
}

export interface EngineFacade {
  // --- navigation -----------------------------------------------------------
  // Every method is async and idempotent: calling one again mid-flight
  // retargets the running transition instead of queueing a second one.

  /** Canonical body selection; continuous prototype always frames the body itself. */
  selectBody(id: BodyId): Promise<void>;
  focusObject(id: BodyId): Promise<void>;
  enterPlanetSystem(id: BodyId): Promise<void>;
  enterBodyDetail(id: BodyId): Promise<void>;
  zoomOut(): Promise<void>;
  resetView(): Promise<void>;

  /** Normalised drag distances; event-level intentions, never frame updates. */
  rotateCamera(dx: number, dy: number): void;
  /** Normalised wheel pixels. Candidate is the body under/near the pointer. */
  zoomCamera(pixels: number, candidateId?: BodyId | null): void;
  resetCamera(): void;

  // --- read-only state for the UI -------------------------------------------

  getState(): EngineState;
  subscribe(listener: (state: EngineState) => void): Unsubscribe;
}
