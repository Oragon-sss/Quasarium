import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { engine, useEngineStore, applyRoute, currentRoute } from '@core/engine/engineStore';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { objectRegistry } from '@core/engine/ObjectRegistry';

beforeEach(() => {
  useEngineStore.getState().setRendererAttached(false);
  useEngineStore.getState().setContinuousPrototype(true);
  useEngineStore
    .getState()
    .setViewport({ width: 1280, height: 800 }, { top: 0, bottom: 0, left: 0, right: 0 });
});
afterEach(() => {
  useEngineStore.getState().setContinuousPrototype(false);
});

describe('continuous camera intentions', () => {
  it('selects and reloads every catalogue body on its canonical parent path', async () => {
    for (const body of objectRegistry.all) {
      await engine.selectBody(body.id);
      const route = currentRoute();
      applyRoute('/');
      applyRoute(route);
      expect(useEngineStore.getState().focusedId).toBe(body.id);
      expect(currentRoute()).toBe(route);
    }
    applyRoute('/jupiter/phobos');
    expect(currentRoute()).toBe('/atlas');
    applyRoute('/europa');
    expect(currentRoute()).toBe('/jupiter/europa');
  });
  it('consumes auto-frame once so wrapped hover status cannot move the camera before wheel', async () => {
    await engine.selectBody('earth');
    useEngineStore
      .getState()
      .setViewport({ width: 390, height: 844 }, { top: 56, bottom: 350, left: 0, right: 0 });
    const framed = useEngineStore.getState().camera.distance;
    useEngineStore
      .getState()
      .setViewport({ width: 390, height: 844 }, { top: 110, bottom: 350, left: 0, right: 0 });
    expect(useEngineStore.getState().camera.distance).toBe(framed);
    engine.zoomCamera(-120, 'earth');
    expect(useEngineStore.getState().camera.distance).toBeCloseTo(framed * Math.exp(-0.216));
    expect(useEngineStore.getState().camera.distance).toBeLessThan(framed);
  });
  it('refines explicit body framing after controls are measured, but preserves manual zoom', async () => {
    await engine.selectBody('earth');
    const first = useEngineStore.getState().camera.distance;
    useEngineStore
      .getState()
      .setViewport({ width: 1280, height: 800 }, { top: 60, bottom: 200, left: 0, right: 0 });
    const framed = useEngineStore.getState().camera.distance;
    expect(framed).toBeGreaterThan(first);
    await engine.selectBody('earth');
    expect(useEngineStore.getState().camera.distance).toBe(framed);
    engine.zoomCamera(-120);
    const manual = useEngineStore.getState().camera.distance;
    useEngineStore
      .getState()
      .setViewport({ width: 1280, height: 800 }, { top: 60, bottom: 100, left: 0, right: 0 });
    expect(useEngineStore.getState().camera.distance).toBe(manual);
  });
  it('selects each body identically from every previous route', async () => {
    for (const start of ['/', '/sun', '/earth', '/earth/detail', '/earth/moon']) {
      for (const [id, route] of [
        ['sun', '/sun'],
        ['earth', '/earth/detail'],
        ['moon', '/earth/moon'],
      ]) {
        applyRoute(start);
        await engine.selectBody(id!);
        expect(currentRoute()).toBe(route);
        expect(useEngineStore.getState().focusedId).toBe(id);
      }
    }
  });
  it('repeated body selection reframes rather than toggling to its system', async () => {
    await engine.selectBody('earth');
    const distance = useEngineStore.getState().camera.distance;
    engine.zoomCamera(120);
    await engine.selectBody('earth');
    expect(currentRoute()).toBe('/earth/detail');
    expect(useEngineStore.getState().camera.distance).toBe(distance);
  });
  it('keeps system overview explicit and back navigation hierarchical', async () => {
    await engine.selectBody('moon');
    await engine.zoomOut();
    expect(currentRoute()).toBe('/earth');
    await engine.selectBody('earth');
    expect(currentRoute()).toBe('/earth/detail');
    await engine.enterPlanetSystem('earth');
    expect(currentRoute()).toBe('/earth');
    await engine.zoomOut();
    expect(currentRoute()).toBe('/atlas');
  });
  it('does not reset through overview when selecting Sun from a moon', async () => {
    await engine.selectBody('moon');
    const changes: Array<string | null> = [];
    const unsubscribe = useEngineStore.subscribe((s) => changes.push(s.focusedId));
    await engine.selectBody('sun');
    unsubscribe();
    expect(changes).not.toContain(null);
    expect(currentRoute()).toBe('/sun');
  });
  it('selects newly active moons but rejects unknown canonical selections without changing focus', async () => {
    await engine.selectBody('earth');
    await engine.selectBody('europa');
    await expect(engine.selectBody('missing')).rejects.toThrow();
    expect(currentRoute()).toBe('/jupiter/europa');
  });
  it('retargets another active body without replacing the world or resetting distance', async () => {
    await engine.enterPlanetSystem('earth');
    const before = useEngineStore.getState().camera.distance;
    engine.zoomCamera(-120, 'moon');
    expect(useEngineStore.getState().focusedId).toBe('moon');
    expect(useEngineStore.getState().camera.distance).toBeCloseTo(before * Math.exp(-0.216));
  });
  it('supports planet systems and detail for the full active catalogue', async () => {
    await engine.enterPlanetSystem('jupiter');
    expect(currentRoute()).toBe('/jupiter');
    await engine.enterBodyDetail('europa');
    expect(currentRoute()).toBe('/jupiter/europa');
    await expect(engine.enterBodyDetail('unknown')).rejects.toThrow();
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
  it('restores Sun and newly active moon deep links without deleting data', () => {
    applyRoute('/sun');
    expect(currentRoute()).toBe('/sun');
    applyRoute('/jupiter/europa');
    expect(currentRoute()).toBe('/jupiter/europa');
    expect(useEngineStore.getState().focusedId).toBe('europa');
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
