/** Event-level camera intentions; no renderer, timers or scientific data. */
export interface CameraView {
  azimuth: number;
  polar: number;
  zoom: number;
}

export const DEFAULT_VIEW: CameraView = Object.freeze({
  azimuth: 0,
  polar: Math.atan2(1, 0.6),
  zoom: 1,
});

export function rotateView(view: CameraView, dx: number, dy: number): CameraView {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return view;
  return {
    ...view,
    azimuth: (view.azimuth - dx * Math.PI * 2) % (Math.PI * 2),
    polar: Math.max(0.12, Math.min(Math.PI - 0.12, view.polar - dy * Math.PI)),
  };
}

/** Line/page wheels and trackpads share pixel units; one event cannot skip plans. */
export function wheelPixels(delta: number, mode: number, height: number): number {
  if (!Number.isFinite(delta)) return 0;
  const pixels = delta * (mode === 1 ? 16 : mode === 2 ? height : 1);
  return Math.max(-120, Math.min(120, pixels));
}

export function wheelZoom(view: CameraView, pixels: number): number {
  if (!Number.isFinite(pixels)) return view.zoom;
  return view.zoom * Math.exp(Math.max(-120, Math.min(120, pixels)) * 0.0018);
}

export const ZOOM_IN_EDGE = 0.48;
export const ZOOM_OUT_EDGE = 1.8;
export const DETAIL_MIN_ZOOM = 0.72;
