import { describe, expect, it } from 'vitest';
import { DEFAULT_VIEW, rotateView, wheelPixels, wheelZoom } from '@core/camera/gestures';

describe('camera intentions', () => {
  it('normalises pixel, line and page wheels and caps a single event', () => {
    expect(wheelPixels(3, 1, 800)).toBe(48);
    expect(wheelPixels(-1, 2, 800)).toBe(-120);
    expect(wheelPixels(0.5, 0, 800)).toBe(0.5);
    expect(wheelPixels(NaN, 0, 800)).toBe(0);
  });
  it('zooms exponentially and reversibly, independent of wheel direction', () => {
    const zoom = wheelZoom(DEFAULT_VIEW, 60);
    expect(zoom).toBeGreaterThan(1);
    expect(wheelZoom({ ...DEFAULT_VIEW, zoom }, -60)).toBeCloseTo(1);
    expect(wheelZoom(DEFAULT_VIEW, Infinity)).toBe(1);
  });
  it('allows a full orbit but clamps poles and rejects invalid drags', () => {
    const view = rotateView(DEFAULT_VIEW, 0.25, 0.1);
    expect(view.azimuth).toBeCloseTo(-Math.PI / 2);
    expect(view.zoom).toBe(1);
    expect(rotateView(view, 0, 999).polar).toBe(0.12);
    expect(rotateView(view, 0, -999).polar).toBeCloseTo(Math.PI - 0.12);
    expect(rotateView(view, NaN, 1)).toBe(view);
  });
});
