import { beforeEach, describe, expect, it } from 'vitest';
import { applyRoute, currentRoute, engine, useEngineStore } from '@core/engine/engineStore';
import { INITIAL_SCALE_STATE } from '@core/scale/scaleLevel';
import { NO_INSETS } from '@core/camera/framing';

/**
 * The engine facade, driven exactly as the interface drives it.
 *
 * No renderer is attached here, so navigation completes instantly — the same
 * path the 2D fallback takes. That the reference journeys work without a
 * renderer at all is a feature, not a limitation of the test.
 */

beforeEach(() => {
  useEngineStore.setState({
    scale: INITIAL_SCALE_STATE,
    focusedId: null,
    hoveredId: null,
    isTransitioning: false,
    hasRenderer: false,
  });
  // Recomputes the camera from the reset state; without this a test inherits
  // whatever camera the previous one left behind.
  useEngineStore.getState().setViewport({ width: 1280, height: 800 }, NO_INSETS);
});

describe('reference journey: Earth and the Moon', () => {
  it('inspects a planet, restores the deep link, then returns to its system', async () => {
    await engine.enterPlanetSystem('earth');
    const systemDistance = useEngineStore.getState().camera.distance;
    await engine.enterBodyDetail('earth');
    expect(currentRoute()).toBe('/earth/detail');
    expect(engine.getState().level).toBe('BODY_DETAIL');
    expect(useEngineStore.getState().camera.distance).toBeLessThan(systemDistance);
    applyRoute('/jupiter/detail');
    expect(engine.getState().focusedId).toBe('jupiter');
    expect(engine.getState().level).toBe('BODY_DETAIL');
    await engine.zoomOut();
    expect(currentRoute()).toBe('/jupiter');
    expect(engine.getState().level).toBe('PLANET_SYSTEM');
  });
  it('does not treat a star or moon as a planet-detail route', () => {
    applyRoute('/sun/detail');
    expect(engine.getState().level).toBe('SOLAR_SYSTEM');
    applyRoute('/moon/detail');
    expect(currentRoute()).toBe('/earth/moon');
    expect(engine.getState().focusedId).toBe('moon');
  });
  it('goes down to the Moon and back up again', async () => {
    expect(engine.getState().level).toBe('SOLAR_SYSTEM');

    await engine.enterPlanetSystem('earth');
    expect(engine.getState().level).toBe('PLANET_SYSTEM');
    expect(engine.getState().path).toEqual(['earth']);

    await engine.enterBodyDetail('moon');
    expect(engine.getState().level).toBe('BODY_DETAIL');
    expect(engine.getState().path).toEqual(['earth', 'moon']);

    await engine.zoomOut();
    expect(engine.getState().level).toBe('PLANET_SYSTEM');
    expect(engine.getState().focusedId).toBe('earth');

    await engine.zoomOut();
    expect(engine.getState().level).toBe('SOLAR_SYSTEM');
    expect(engine.getState().path).toEqual([]);
  });
});

describe('reference journeys: the other two', () => {
  it('reaches Europa through Jupiter', async () => {
    await engine.enterPlanetSystem('jupiter');
    await engine.enterBodyDetail('europa');

    expect(engine.getState().path).toEqual(['jupiter', 'europa']);
    expect(engine.getState().level).toBe('BODY_DETAIL');
  });

  it('reaches Titan through Saturn', async () => {
    await engine.enterPlanetSystem('saturn');
    await engine.enterBodyDetail('titan');

    expect(engine.getState().path).toEqual(['saturn', 'titan']);
  });

  it('uses the same facade for all three, with no special cases', async () => {
    // If any journey needed its own code path, this loop would not pass.
    for (const [planet, moon] of [
      ['earth', 'moon'],
      ['jupiter', 'europa'],
      ['saturn', 'titan'],
    ] as const) {
      await engine.resetView();
      await engine.enterPlanetSystem(planet);
      await engine.enterBodyDetail(moon);

      expect(engine.getState().path).toEqual([planet, moon]);
    }
  });
});

describe('navigation rules', () => {
  it('frames the Sun without changing scale and restores the system overview', async () => {
    const overviewDistance = useEngineStore.getState().camera.distance;
    await engine.focusObject('sun');
    expect(engine.getState().level).toBe('SOLAR_SYSTEM');
    expect(engine.getState().focusedId).toBe('sun');
    expect(useEngineStore.getState().camera.distance).toBeLessThan(overviewDistance);
    await engine.resetView();
    expect(engine.getState().focusedId).toBeNull();
    expect(useEngineStore.getState().camera.distance).toBeCloseTo(overviewDistance);
  });
  it('treats zooming out at the top as a no-op, not an error', async () => {
    await engine.zoomOut();
    expect(engine.getState().level).toBe('SOLAR_SYSTEM');
  });

  it('returns to the top from any depth', async () => {
    await engine.enterPlanetSystem('saturn');
    await engine.enterBodyDetail('enceladus');
    await engine.resetView();

    expect(engine.getState().level).toBe('SOLAR_SYSTEM');
    expect(engine.getState().focusedId).toBeNull();
  });

  it('opens a moon directly, as a search result would', async () => {
    // Arriving at Europa from a search must land in the same state as walking
    // there through Jupiter, or the two navigation paths diverge.
    await engine.enterBodyDetail('europa');

    expect(engine.getState().path).toEqual(['jupiter', 'europa']);
    expect(engine.getState().level).toBe('BODY_DETAIL');
  });

  it('refuses to navigate to a body that does not exist', async () => {
    await expect(engine.enterPlanetSystem('nonexistent-body')).rejects.toThrow();
    await expect(engine.focusObject('nibiru')).rejects.toThrow();
  });

  it('ignores a repeated navigation to where it already is', async () => {
    await engine.enterPlanetSystem('mars');
    const before = engine.getState();

    await engine.enterPlanetSystem('mars');
    expect(engine.getState()).toEqual(before);
  });
});

describe('routes', () => {
  it('reports a route that matches the current state', async () => {
    expect(currentRoute()).toBe('/atlas');

    await engine.enterPlanetSystem('jupiter');
    expect(currentRoute()).toBe('/jupiter');

    await engine.enterBodyDetail('europa');
    expect(currentRoute()).toBe('/jupiter/europa');
  });

  it('restores state from a route', () => {
    applyRoute('/saturn/titan');

    expect(engine.getState().level).toBe('BODY_DETAIL');
    expect(engine.getState().path).toEqual(['saturn', 'titan']);
  });

  it('ignores route segments that name nothing in the catalogue', () => {
    // A stale or hand-edited link must not break the atlas.
    applyRoute('/jupiter/atlantis');

    expect(engine.getState().path).toEqual(['jupiter']);
    expect(engine.getState().level).toBe('PLANET_SYSTEM');
  });

  it('round-trips every reachable route', async () => {
    for (const route of ['/atlas', '/mars', '/mars/phobos', '/uranus/oberon']) {
      applyRoute(route);
      expect(currentRoute()).toBe(route);
    }
  });
});

describe('camera targeting', () => {
  it('moves the continuous camera closer through the full Jupiter family', async () => {
    useEngineStore.getState().setContinuousPrototype(true);
    try {
      const system = useEngineStore.getState().camera.distance;
      await engine.enterPlanetSystem('jupiter');
      const planet = useEngineStore.getState().camera.distance;
      await engine.enterBodyDetail('europa');
      const body = useEngineStore.getState().camera.distance;
      expect(planet).toBeLessThan(system);
      expect(body).toBeLessThan(planet);
    } finally {
      useEngineStore.getState().setContinuousPrototype(false);
    }
  });

  it('keeps the object clear of the panels', () => {
    useEngineStore
      .getState()
      .setViewport({ width: 1280, height: 800 }, { top: 64, right: 360, bottom: 0, left: 280 });

    // A wider right panel pushes the subject left; without this the inspector
    // would sit on top of whatever the reader just selected.
    expect(useEngineStore.getState().camera.offsetX).toBeGreaterThan(0);
  });

  it('reframes on resize without starting a transition', () => {
    const before = useEngineStore.getState().camera.distance;
    useEngineStore.getState().setViewport({ width: 640, height: 900 });

    expect(useEngineStore.getState().camera.distance).not.toBe(before);
    expect(useEngineStore.getState().isTransitioning).toBe(false);
  });

  it('widens the field of view on a narrow screen', () => {
    useEngineStore.getState().setViewport({ width: 390, height: 844 });
    expect(useEngineStore.getState().fovDeg).toBe(50);

    useEngineStore.getState().setViewport({ width: 1440, height: 900 });
    expect(useEngineStore.getState().fovDeg).toBe(45);
  });
});

describe('subscription', () => {
  it('notifies the interface when navigation happens', async () => {
    const seen: string[] = [];
    const unsubscribe = engine.subscribe((state) => seen.push(state.level));

    await engine.enterPlanetSystem('venus');
    unsubscribe();
    await engine.resetView();

    expect(seen).toContain('PLANET_SYSTEM');
    expect(seen.filter((level) => level === 'SOLAR_SYSTEM')).toHaveLength(0);
  });
});
