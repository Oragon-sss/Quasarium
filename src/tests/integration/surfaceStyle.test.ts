import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { engine, useEngineStore, currentRoute } from '@core/engine/engineStore';
import { supportsIllustration, ILLUSTRATED_DISCLOSURE } from '@visual/bodies/illustratedStyle';

beforeEach(() => {
  useEngineStore.getState().setRendererAttached(false);
  useEngineStore.getState().setContinuousPrototype(true);
});
afterEach(() => useEngineStore.getState().setContinuousPrototype(false));
describe('reversible illustrated pilot', () => {
  it('defaults to source maps in both the continuous prototype and historical atlas', () => {
    expect(useEngineStore.getState().surfaceStyle).toBe('map');
    useEngineStore.getState().setSurfaceStyle('illustrated');
    useEngineStore.getState().setContinuousPrototype(true);
    expect(useEngineStore.getState().surfaceStyle).toBe('map');
    useEngineStore.getState().setContinuousPrototype(false);
    expect(useEngineStore.getState().surfaceStyle).toBe('map');
  });
  it('changes rendering style without touching the camera, view, scale or orbit clock controls', async () => {
    await engine.selectBody('earth');
    engine.rotateCamera(0.1, 0.2);
    engine.zoomCamera(-120);
    const before = useEngineStore.getState();
    useEngineStore.getState().setSurfaceStyle('map');
    const after = useEngineStore.getState();
    expect(after.camera).toBe(before.camera);
    expect(after.view).toBe(before.view);
    expect(after.scale).toBe(before.scale);
    expect(after.paused).toBe(before.paused);
    expect(currentRoute()).toBe('/earth/detail');
  });
  it('retains the choice between bodies but rejects invalid styles', async () => {
    useEngineStore.getState().setSurfaceStyle('map');
    await engine.selectBody('moon');
    expect(useEngineStore.getState().surfaceStyle).toBe('map');
    await engine.selectBody('sun');
    expect(useEngineStore.getState().surfaceStyle).toBe('map');
    expect(() => useEngineStore.getState().setSurfaceStyle('invalid' as 'map')).toThrow(
      'Unknown surface style',
    );
  });
  it('limits the pilot to Earth and Moon and labels artificial clouds and colours', () => {
    expect(['earth', 'moon', 'sun', 'jupiter', 'saturn'].filter(supportsIllustration)).toEqual([
      'earth',
      'moon',
    ]);
    expect(ILLUSTRATED_DISCLOSURE).toContain('не текущая погода');
    expect(ILLUSTRATED_DISCLOSURE).toContain('не предназначена для измерений');
  });
});
