/**
 * Where to put the camera so an object is properly framed.
 *
 * The part that is easy to get wrong: the viewport is not the visible area.
 * Panels cover the left, right and top of the screen, so aiming the camera at
 * the centre of the window puts the selected object underneath the inspector.
 * Every function here works against the *visible* rectangle instead.
 *
 * Pure maths, no Three.js — which is what makes it testable without a renderer.
 */

export interface Viewport {
  width: number;
  height: number;
}

/** Screen area covered by interface panels, in CSS pixels. Supplied by K-004. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

export interface FramingRequest {
  /** Radius of the object to frame, in scene units. */
  radius: number;
  /** Vertical field of view, degrees. */
  fovDeg: number;
  viewport: Viewport;
  insets?: Insets;
  /** Share of the visible area the object should occupy. 0.6 leaves room to breathe. */
  fill?: number;
}

export interface Framing {
  /** Distance from the target, in scene units. */
  distance: number;
  /**
   * Added to both the camera position and its look-at point, which slides the
   * object across the screen without turning the camera.
   */
  offsetX: number;
  offsetY: number;
}

const DEG = Math.PI / 180;

/** Keep the full heliocentric envelope in the frustum even on narrow overview layouts. */
export function sceneFarPlane(cameraDistanceFromSun: number, worldExtent: number): number {
  if (
    !Number.isFinite(cameraDistanceFromSun) ||
    !Number.isFinite(worldExtent) ||
    cameraDistanceFromSun < 0 ||
    worldExtent < 0
  )
    throw new RangeError('Finite non-negative scene bounds required');
  return Math.max(4000, cameraDistanceFromSun + worldExtent * 1.1);
}

/**
 * The fraction of the window still visible after the panels take their share.
 * Returns zero for a degenerate layout rather than dividing by it.
 */
export function visibleFraction(viewport: Viewport, insets: Insets): { x: number; y: number } {
  const width = viewport.width - insets.left - insets.right;
  const height = viewport.height - insets.top - insets.bottom;

  return {
    x: viewport.width > 0 ? Math.max(width, 0) / viewport.width : 0,
    y: viewport.height > 0 ? Math.max(height, 0) / viewport.height : 0,
  };
}

/**
 * Distance and offset that place `radius` neatly inside the visible rectangle.
 *
 * Both dimensions are checked and the larger distance wins, so a wide object in
 * a narrow visible strip is pulled back rather than cropped.
 */
export function frameObject(request: FramingRequest): Framing {
  const { radius, fovDeg, viewport } = request;
  const insets = request.insets ?? NO_INSETS;
  const fill = request.fill ?? 0.6;

  if (radius <= 0) throw new RangeError(`radius must be positive, received ${radius}`);
  if (fovDeg <= 0 || fovDeg >= 180) throw new RangeError(`fov must be in (0, 180), received ${fovDeg}`);
  if (fill <= 0 || fill > 1) throw new RangeError(`fill must be in (0, 1], received ${fill}`);
  if (viewport.width <= 0 || viewport.height <= 0) {
    throw new RangeError('viewport must have a positive width and height');
  }

  const visible = visibleFraction(viewport, insets);
  // A layout that leaves no room at all still has to produce a usable camera,
  // so fall back to the full viewport rather than returning infinity.
  const fractionX = visible.x > 0.05 ? visible.x : 1;
  const fractionY = visible.y > 0.05 ? visible.y : 1;

  const aspect = viewport.width / viewport.height;
  const halfFov = (fovDeg * DEG) / 2;

  // Frustum height needed for the object to fill `fill` of the visible height.
  const heightForVertical = (2 * radius) / (fill * fractionY);
  // And for it to fill `fill` of the visible width.
  const heightForHorizontal = (2 * radius) / (fill * fractionX) / aspect;

  const frustumHeight = Math.max(heightForVertical, heightForHorizontal);
  const distance = frustumHeight / (2 * Math.tan(halfFov));

  const frustumWidth = frustumHeight * aspect;
  const worldPerPixelX = frustumWidth / viewport.width;
  const worldPerPixelY = frustumHeight / viewport.height;

  // Centre of the visible rectangle, relative to the centre of the window,
  // in pixels, with x growing right and y growing up.
  const visibleCentreX = (insets.left - insets.right) / 2;
  const visibleCentreY = (insets.bottom - insets.top) / 2;

  // Shifting the look-at point one way makes the object appear the other way.
  return {
    distance,
    offsetX: -visibleCentreX * worldPerPixelX,
    offsetY: -visibleCentreY * worldPerPixelY,
  };
}

/**
 * Projected diameter of an object, in CSS pixels — the metric the LOD system
 * runs on (docs/adr/0003). Distance in metres tells you nothing here, because
 * the presentation scale changes underneath you.
 */
export function projectedDiameterPx(
  radius: number,
  distance: number,
  fovDeg: number,
  viewportHeight: number,
): number {
  if (distance <= 0) return Number.POSITIVE_INFINITY;

  const halfFov = (fovDeg * DEG) / 2;
  const frustumHeight = 2 * distance * Math.tan(halfFov);
  return ((2 * radius) / frustumHeight) * viewportHeight;
}

/**
 * Smallest camera distance at which an object still fits the visible area —
 * how close the camera may go before the object overflows the frame.
 */
export function minimumDistance(request: FramingRequest): number {
  return frameObject({ ...request, fill: 1 }).distance;
}
