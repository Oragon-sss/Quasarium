import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { engine, useEngineStore, applyRoute, currentRoute } from '@core/engine/engineStore';
import { coordinateMapper } from '@core/scale/CoordinateMapper';

beforeEach(() => {
  useEngineStore.getState().setRendererAttached(false);
  useEngineStore.getState().setContinuousPrototype(true);
  useEngineStore.getState().setViewport({ width: 1280, height: 800 });
});
afterEach(() => {
  useEngineStore.getState().setContinuousPrototype(false);
});

describe('continuous camera intentions', () => {
  it('retargets another active body without replacing the world or resetting distance', async () => {
    await engine.enterPlanetSystem('earth');
    const before = useEngineStore.getState().camera.distance;
    engine.zoomCamera(-120, 'moon');
    expect(useEngineStore.getState().focusedId).toBe('moon');
    expect(useEngineStore.getState().camera.distance).toBeCloseTo(before * Math.exp(-0.216));
  });
  it('rejects inactive bodies in public navigation intents', async () => {
    await expect(engine.enterPlanetSystem('jupiter')).rejects.toThrow('not active');
    await expect(engine.enterBodyDetail('europa')).rejects.toThrow('not active');
    await expect(engine.focusObject('venus')).rejects.toThrow('not active');
  });
  it('zooms distance without resetting it at old plan thresholds', () => {
    const start = useEngineStore.getState().camera.distance;
    for (let i = 0; i < 12; i++) engine.zoomCamera(-120, 'earth');
    const end = useEngineStore.getState();
    expect(end.focusedId).toBe('earth');
    expect(end.camera.distance).toBeCloseTo(start * Math.exp(-120 * 0.0018 * 12));
    expect(end.view.zoom).toBe(1);
    expect(coordinateMapper.prototypeRadius('earth')).toBe(1);
  });
  it('guards the surface and allows the user to back away again', async () => {
    await engine.enterBodyDetail('moon');
    for (let i = 0; i < 80; i++) engine.zoomCamera(-120, 'moon');
    const close = useEngineStore.getState().camera.distance;
    expect(close).toBeCloseTo(coordinateMapper.prototypeRadius('moon') * 1.5);
    engine.zoomCamera(120, 'moon');
    expect(useEngineStore.getState().camera.distance).toBeGreaterThan(close);
  });
  it('points to the persistent body rather than bringing it to the origin', async () => {
    await engine.enterBodyDetail('moon');
    const p = coordinateMapper.prototypePosition('moon');
    const c = useEngineStore.getState().camera;
    expect([c.lookAtX, c.lookAtY, c.lookAtZ]).toEqual([p.x, p.y, p.z]);
    expect(currentRoute()).toBe('/earth/moon');
  });
  it('restores Sun and rejects inactive deep links without deleting data', () => {
    applyRoute('/sun');
    expect(currentRoute()).toBe('/sun');
    applyRoute('/jupiter/europa');
    expect(currentRoute()).toBe('/');
    expect(useEngineStore.getState().focusedId).toBeNull();
  });
  it('keeps manual distance and orientation on viewport resize', () => {
    engine.rotateCamera(0.1, 0.1);
    engine.zoomCamera(-120, 'earth');
    const { camera, view } = useEngineStore.getState();
    useEngineStore.getState().setViewport({ width: 390, height: 844 });
    expect(useEngineStore.getState().camera.distance).toBe(camera.distance);
    expect(useEngineStore.getState().view).toEqual(view);
  });
  it('can reset overview even when already on its route', async () => {
    engine.zoomCamera(-120);
    const d = useEngineStore.getState().camera.distance;
    await engine.resetView();
    expect(useEngineStore.getState().camera.distance).toBeGreaterThan(d);
  });
});
