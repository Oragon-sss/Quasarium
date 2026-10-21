import { describe, expect, it, vi } from 'vitest';
import { observeGraphicsContext } from '@core/performance/graphicsContext';

describe('graphics context lifecycle', () => {
  it('opts into restore and reports repeated loss/restore without creating a context', () => {
    const canvas = Object.assign(new EventTarget(), { getContext: vi.fn() }) as unknown as HTMLCanvasElement;
    const getContext = vi.spyOn(canvas, 'getContext');
    const changed = vi.fn();
    const cleanup = observeGraphicsContext(canvas, changed);
    for (let i = 0; i < 3; i++) {
      const event = new Event('webglcontextlost', { cancelable: true });
      canvas.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      canvas.dispatchEvent(new Event('webglcontextrestored'));
    }
    expect(changed.mock.calls).toEqual([[true], [false], [true], [false], [true], [false]]);
    expect(getContext).not.toHaveBeenCalled();
    cleanup();
  });
  it('removes both listeners on cleanup, including StrictMode reattachment', () => {
    const canvas = Object.assign(new EventTarget(), { getContext: vi.fn() }) as unknown as HTMLCanvasElement;
    const old = vi.fn(),
      active = vi.fn();
    observeGraphicsContext(canvas, old)();
    const cleanup = observeGraphicsContext(canvas, active);
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    cleanup();
    canvas.dispatchEvent(new Event('webglcontextlost'));
    expect(old).not.toHaveBeenCalled();
    expect(active.mock.calls).toEqual([[true], [false]]);
  });
});
