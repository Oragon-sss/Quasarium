import { describe, it, expect, vi, afterEach } from 'vitest';
import { AssetManager, surfaceQuality } from '@core/assets/AssetManager';

afterEach(() => vi.useRealTimers());
describe('AssetManager leases', () => {
  it('deduplicates concurrent requests and only disposes after the final lease', async () => {
    vi.useFakeTimers();
    const value = { dispose: vi.fn() };
    const load = vi.fn(async () => value);
    const manager = new AssetManager(load, 100);
    const a = manager.acquire('/map');
    const b = manager.acquire('/map');
    expect(await a.ready).toBe(await b.ready);
    expect(load).toHaveBeenCalledTimes(1);
    a.release();
    a.release();
    vi.advanceTimersByTime(200);
    expect(value.dispose).not.toHaveBeenCalled();
    b.release();
    vi.advanceTimersByTime(99);
    expect(manager.size).toBe(1);
    vi.advanceTimersByTime(1);
    expect(manager.size).toBe(0);
    expect(value.dispose).toHaveBeenCalledTimes(1);
  });
  it('reuses resources during the grace period', async () => {
    vi.useFakeTimers();
    const value = { dispose: vi.fn() };
    const load = vi.fn(async () => value);
    const manager = new AssetManager(load, 100);
    const a = manager.acquire('/map');
    await a.ready;
    a.release();
    vi.advanceTimersByTime(50);
    const b = manager.acquire('/map');
    await b.ready;
    vi.advanceTimersByTime(100);
    expect(load).toHaveBeenCalledTimes(1);
    expect(value.dispose).not.toHaveBeenCalled();
    b.release();
    vi.advanceTimersByTime(100);
    expect(value.dispose).toHaveBeenCalledTimes(1);
  });
  it('disposes a late result after its lease expired', async () => {
    vi.useFakeTimers();
    const value = { dispose: vi.fn() };
    let complete!: (resource: typeof value) => void;
    const manager = new AssetManager(
      () =>
        new Promise<typeof value>((resolve) => {
          complete = resolve;
        }),
      100,
    );
    const a = manager.acquire('/map');
    await Promise.resolve();
    a.release();
    vi.advanceTimersByTime(100);
    complete(value);
    await a.ready;
    expect(value.dispose).toHaveBeenCalledTimes(1);
    expect(manager.size).toBe(0);
  });
  it('retries a rejected request and does not let an old release remove a new entry', async () => {
    vi.useFakeTimers();
    const value = { dispose: vi.fn() };
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(value);
    const manager = new AssetManager(load, 100);
    const a = manager.acquire('/map');
    await expect(a.ready).rejects.toThrow('offline');
    const b = manager.acquire('/map');
    await b.ready;
    a.release();
    vi.advanceTimersByTime(100);
    expect(manager.size).toBe(1);
    expect(value.dispose).not.toHaveBeenCalled();
    b.release();
    vi.advanceTimersByTime(100);
    expect(manager.size).toBe(0);
  });
});
describe('surface quality', () => {
  it('uses marker tiers, caps mobile at 2K and applies hysteresis', () => {
    expect(surfaceQuality(20, false)).toBe('low');
    expect(surfaceQuality(100, false)).toBe('medium');
    expect(surfaceQuality(240, false)).toBe('high');
    expect(surfaceQuality(1000, true)).toBe('medium');
    expect(surfaceQuality(190, false, 'high')).toBe('high');
    expect(surfaceQuality(70, false, 'medium')).toBe('medium');
    expect(surfaceQuality(50, false, 'medium')).toBe('low');
  });
});
