import { beforeEach, describe, expect, it } from 'vitest';
import { currentRoute, engine, useEngineStore } from '@core/engine/engineStore';
import { DEFAULT_VIEW, DETAIL_MIN_ZOOM, ZOOM_IN_EDGE, ZOOM_OUT_EDGE } from '@core/camera/gestures';
import { INITIAL_SCALE_STATE } from '@core/scale/scaleLevel';
import { NO_INSETS } from '@core/camera/framing';

beforeEach(() => {
  useEngineStore.getState().setRendererAttached(false);
  useEngineStore.setState({
    scale: INITIAL_SCALE_STATE,
    focusedId: null,
    hoveredId: null,
    isTransitioning: false,
    view: DEFAULT_VIEW,
  });
  useEngineStore.getState().setViewport({ width: 1280, height: 800 }, NO_INSETS);
});
function nearEdge(zoom: number) {
  useEngineStore.setState({ view: { ...useEngineStore.getState().view, zoom } });
}

describe('wheel scale navigation', () => {
  it('uses a planet under the pointer and preserves orbit direction across scales', () => {
    engine.rotateCamera(0.1, 0.05);
    const azimuth = useEngineStore.getState().view.azimuth;
    nearEdge(ZOOM_IN_EDGE);
    engine.zoomCamera(-120, 'earth');
    expect(currentRoute()).toBe('/earth');
    expect(useEngineStore.getState().view).toMatchObject({ azimuth, zoom: 1 });
    nearEdge(ZOOM_IN_EDGE);
    engine.zoomCamera(-120, 'moon');
    expect(currentRoute()).toBe('/earth/moon');
    nearEdge(ZOOM_OUT_EDGE);
    engine.zoomCamera(120);
    expect(currentRoute()).toBe('/earth');
    nearEdge(ZOOM_OUT_EDGE);
    engine.zoomCamera(120);
    expect(currentRoute()).toBe('/atlas');
  });
  it('zooms a planet system into its planet when no moon is pointed at', async () => {
    await engine.enterPlanetSystem('jupiter');
    nearEdge(ZOOM_IN_EDGE);
    engine.zoomCamera(-120, 'titan');
    expect(currentRoute()).toBe('/jupiter/detail');
  });
  it('skips empty systems for Mercury and Venus in both directions', () => {
    for (const id of ['mercury', 'venus']) {
      nearEdge(ZOOM_IN_EDGE);
      engine.zoomCamera(-120, id);
      expect(currentRoute()).toBe(`/${id}/detail`);
      nearEdge(ZOOM_OUT_EDGE);
      engine.zoomCamera(120);
      expect(currentRoute()).toBe('/atlas');
    }
  });
  it('inspects the Sun in the existing solar scale and wheels back to the overview', () => {
    nearEdge(ZOOM_IN_EDGE);
    engine.zoomCamera(-120, 'sun');
    expect(engine.getState()).toMatchObject({ level: 'SOLAR_SYSTEM', focusedId: 'sun' });
    nearEdge(ZOOM_OUT_EDGE);
    engine.zoomCamera(120);
    expect(engine.getState().focusedId).toBeNull();
  });
  it('does not choose an arbitrary planet on empty sky or accept unknown IDs', () => {
    nearEdge(ZOOM_IN_EDGE);
    engine.zoomCamera(-120, 'nibiru');
    expect(currentRoute()).toBe('/atlas');
    expect(useEngineStore.getState().view.zoom).toBe(ZOOM_IN_EDGE);
  });
  it('bounds close-up zoom so the camera cannot go inside the body', async () => {
    await engine.enterBodyDetail('europa');
    for (let i = 0; i < 20; i++) engine.zoomCamera(-120);
    expect(useEngineStore.getState().view.zoom).toBe(DETAIL_MIN_ZOOM);
    expect(currentRoute()).toBe('/jupiter/europa');
  });
  it('ignores a wheel burst during navigation and never queues another level', () => {
    useEngineStore.getState().setRendererAttached(true);
    nearEdge(ZOOM_IN_EDGE);
    engine.zoomCamera(-120, 'earth');
    expect(useEngineStore.getState().isTransitioning).toBe(true);
    nearEdge(ZOOM_IN_EDGE);
    engine.zoomCamera(-120, 'moon');
    expect(currentRoute()).toBe('/earth');
    useEngineStore.getState().reportTransitionComplete();
  });
  it('keeps the user view through resize but resets it on button navigation', async () => {
    engine.rotateCamera(0.2, 0.1);
    engine.zoomCamera(-60);
    const before = useEngineStore.getState().view;
    useEngineStore.getState().setViewport({ width: 390, height: 844 });
    expect(useEngineStore.getState().view).toEqual(before);
    await engine.enterPlanetSystem('earth');
    expect(useEngineStore.getState().view).toEqual(DEFAULT_VIEW);
    engine.rotateCamera(0.1, 0);
    engine.resetCamera();
    expect(useEngineStore.getState().view).toEqual(DEFAULT_VIEW);
    expect(currentRoute()).toBe('/earth');
  });
});
