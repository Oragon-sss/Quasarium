import { describe, expect, it } from 'vitest';
import {
  frameObject,
  sceneFarPlane,
  minimumDistance,
  NO_INSETS,
  projectedDiameterPx,
  visibleFraction,
  type Insets,
  type Viewport,
} from '@core/camera/framing';

const DESKTOP: Viewport = { width: 1280, height: 800 };
const DESKTOP_INSETS: Insets = { top: 64, right: 360, bottom: 0, left: 280 };

describe('visible area', () => {
  it('keeps distant dwarf overview bounds inside the far plane without reducing detail precision', () => {
    const frame = frameObject({
      radius: 700,
      fovDeg: 50,
      viewport: { width: 393, height: 851 },
      insets: { top: 60, bottom: 360, left: 0, right: 0 },
      fill: 0.72,
    });
    const distance = frame.distance * Math.hypot(1, 0.6);
    expect(distance).toBeGreaterThan(4000);
    expect(sceneFarPlane(distance, 800)).toBeGreaterThan(distance + 800);
    expect(sceneFarPlane(10, 800)).toBe(4000);
    expect(() => sceneFarPlane(Infinity, 800)).toThrow();
  });
  it('is the whole window when nothing covers it', () => {
    expect(visibleFraction(DESKTOP, NO_INSETS)).toEqual({ x: 1, y: 1 });
  });

  it('shrinks by exactly what the panels take', () => {
    const fraction = visibleFraction(DESKTOP, DESKTOP_INSETS);
    expect(fraction.x).toBeCloseTo((1280 - 280 - 360) / 1280, 10);
    expect(fraction.y).toBeCloseTo((800 - 64) / 800, 10);
  });

  it('never goes negative on an absurd layout', () => {
    const fraction = visibleFraction(DESKTOP, { top: 0, right: 900, bottom: 0, left: 900 });
    expect(fraction.x).toBe(0);
  });
});

describe('framing an object', () => {
  it('puts the camera farther away for a bigger object', () => {
    const near = frameObject({ radius: 1, fovDeg: 45, viewport: DESKTOP });
    const far = frameObject({ radius: 10, fovDeg: 45, viewport: DESKTOP });
    expect(far.distance).toBeCloseTo(near.distance * 10, 6);
  });

  it('pulls back when panels leave less room', () => {
    // The bug this prevents: framing against the whole window, then discovering
    // the inspector covers the planet.
    const full = frameObject({ radius: 5, fovDeg: 45, viewport: DESKTOP });
    const cramped = frameObject({ radius: 5, fovDeg: 45, viewport: DESKTOP, insets: DESKTOP_INSETS });

    expect(cramped.distance).toBeGreaterThan(full.distance);
  });

  it('does not shift the view when nothing covers it', () => {
    const framing = frameObject({ radius: 5, fovDeg: 45, viewport: DESKTOP });
    expect(framing.offsetX).toBeCloseTo(0, 10);
    expect(framing.offsetY).toBeCloseTo(0, 10);
  });

  it('shifts the object away from the wider panel', () => {
    // Right panel is wider than the left, so the free space — and the object —
    // belongs left of centre.
    const framing = frameObject({ radius: 5, fovDeg: 45, viewport: DESKTOP, insets: DESKTOP_INSETS });
    expect(framing.offsetX).toBeGreaterThan(0);
  });

  it('shifts the object below centre when only the top is covered', () => {
    const framing = frameObject({
      radius: 5,
      fovDeg: 45,
      viewport: DESKTOP,
      insets: { top: 100, right: 0, bottom: 0, left: 0 },
    });
    expect(framing.offsetY).toBeGreaterThan(0);
  });

  it('leaves the object centred when the panels are symmetric', () => {
    const framing = frameObject({
      radius: 5,
      fovDeg: 45,
      viewport: DESKTOP,
      insets: { top: 50, right: 200, bottom: 50, left: 200 },
    });
    expect(framing.offsetX).toBeCloseTo(0, 10);
    expect(framing.offsetY).toBeCloseTo(0, 10);
  });

  it('survives a layout with no room left, instead of returning infinity', () => {
    const framing = frameObject({
      radius: 5,
      fovDeg: 45,
      viewport: DESKTOP,
      insets: { top: 400, right: 640, bottom: 400, left: 640 },
    });
    expect(Number.isFinite(framing.distance)).toBe(true);
    expect(framing.distance).toBeGreaterThan(0);
  });

  it('needs less distance with a wider field of view', () => {
    const narrow = frameObject({ radius: 5, fovDeg: 30, viewport: DESKTOP });
    const wide = frameObject({ radius: 5, fovDeg: 60, viewport: DESKTOP });
    expect(wide.distance).toBeLessThan(narrow.distance);
  });

  it('frames a portrait viewport without cropping the object', () => {
    const portrait: Viewport = { width: 390, height: 844 };
    const framing = frameObject({ radius: 5, fovDeg: 50, viewport: portrait, fill: 0.6 });

    const diameter = projectedDiameterPx(5, framing.distance, 50, portrait.height);
    expect(diameter).toBeLessThanOrEqual(portrait.width);
  });

  it('rejects nonsense input rather than producing a broken camera', () => {
    expect(() => frameObject({ radius: 0, fovDeg: 45, viewport: DESKTOP })).toThrow(RangeError);
    expect(() => frameObject({ radius: 1, fovDeg: 0, viewport: DESKTOP })).toThrow(RangeError);
    expect(() => frameObject({ radius: 1, fovDeg: 200, viewport: DESKTOP })).toThrow(RangeError);
    expect(() => frameObject({ radius: 1, fovDeg: 45, viewport: DESKTOP, fill: 0 })).toThrow(RangeError);
    expect(() => frameObject({ radius: 1, fovDeg: 45, viewport: { width: 0, height: 0 } })).toThrow(
      RangeError,
    );
  });
});

describe('projected size', () => {
  it('halves when the distance doubles', () => {
    const near = projectedDiameterPx(1, 10, 45, 800);
    const far = projectedDiameterPx(1, 20, 45, 800);
    expect(far).toBeCloseTo(near / 2, 6);
  });

  it('fills the requested share of the frame after framing', () => {
    const framing = frameObject({ radius: 3, fovDeg: 45, viewport: DESKTOP, fill: 0.5 });
    const diameter = projectedDiameterPx(3, framing.distance, 45, DESKTOP.height);
    expect(diameter / DESKTOP.height).toBeCloseTo(0.5, 2);
  });

  it('reports an object at zero distance as infinitely large rather than dividing by zero', () => {
    expect(projectedDiameterPx(1, 0, 45, 800)).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('minimum distance', () => {
  it('is closer than a comfortable framing', () => {
    const comfortable = frameObject({ radius: 5, fovDeg: 45, viewport: DESKTOP, fill: 0.6 });
    expect(minimumDistance({ radius: 5, fovDeg: 45, viewport: DESKTOP })).toBeLessThan(comfortable.distance);
  });
});
