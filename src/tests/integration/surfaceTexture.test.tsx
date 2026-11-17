import { StrictMode, type ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Texture } from 'three';
import type { SurfaceQuality } from '@core/assets/AssetManager';
import { surfaceAssets, useSurfaceTexture } from '@visual/bodies/useSurfaceTexture';

afterEach(() => vi.restoreAllMocks());
function fixture() {
  const requests: Array<{
    url: string;
    resolve(texture: Texture): void;
    reject(error: Error): void;
    release: ReturnType<typeof vi.fn>;
  }> = [];
  vi.spyOn(surfaceAssets, 'acquire').mockImplementation((url) => {
    let resolve!: (texture: Texture) => void, reject!: (error: Error) => void;
    const ready = new Promise<Texture>((yes, no) => {
      resolve = yes;
      reject = no;
    });
    const release = vi.fn();
    requests.push({ url, resolve, reject, release });
    return { ready, release };
  });
  const props = { id: 'earth', quality: 'low' as SurfaceQuality };
  return { requests, props };
}
const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('surface texture hook', () => {
  it('never clears a mapped body while upgrading or downgrading its quality', async () => {
    const f = fixture();
    const { result, rerender, unmount } = renderHook(({ id, quality }) => useSurfaceTexture(id, quality), {
      initialProps: f.props,
    });
    const low = new Texture(),
      medium = new Texture(),
      high = new Texture();
    await act(async () => {
      f.requests[0]!.resolve(low);
      await flush();
    });
    expect(result.current).toBe(low);
    rerender({ ...f.props, quality: 'high' });
    expect(result.current).toBe(low);
    expect(f.requests.map((r) => r.url)).toEqual([
      '/assets/surfaces/earth-low.webp',
      '/assets/surfaces/earth-medium.webp',
    ]);
    expect(f.requests[0]!.release).not.toHaveBeenCalled();
    await act(async () => {
      f.requests[1]!.resolve(medium);
      await flush();
    });
    expect(result.current).toBe(medium);
    await act(async () => {
      f.requests[2]!.resolve(high);
      await flush();
    });
    expect(result.current).toBe(high);
    rerender({ ...f.props, quality: 'medium' });
    expect(result.current).toBe(high);
    await act(async () => {
      f.requests[3]!.resolve(medium);
      await flush();
    });
    expect(result.current).toBe(medium);
    unmount();
    low.dispose();
    medium.dispose();
    high.dispose();
  });
  it('retains the previous map when its requested replacement fails', async () => {
    const f = fixture();
    const { result, rerender, unmount } = renderHook(({ id, quality }) => useSurfaceTexture(id, quality), {
      initialProps: f.props,
    });
    const low = new Texture();
    await act(async () => {
      f.requests[0]!.resolve(low);
      await flush();
    });
    rerender({ ...f.props, quality: 'medium' });
    await act(async () => {
      f.requests[1]!.reject(new Error('offline'));
      await flush();
    });
    expect(result.current).toBe(low);
    expect(f.requests[0]!.release).not.toHaveBeenCalled();
    unmount();
    expect(f.requests[0]!.release).toHaveBeenCalledTimes(1);
    low.dispose();
  });
  it('never displays a different body or its late asynchronous completion', async () => {
    const f = fixture();
    const { result, rerender, unmount } = renderHook(({ id, quality }) => useSurfaceTexture(id, quality), {
      initialProps: f.props,
    });
    const earth = new Texture(),
      moon = new Texture();
    rerender({ ...f.props, id: 'moon' });
    expect(result.current).toBeNull();
    await act(async () => {
      f.requests[0]!.resolve(earth);
      await flush();
    });
    expect(result.current).toBeNull();
    await act(async () => {
      f.requests[1]!.resolve(moon);
      await flush();
    });
    expect(result.current).toBe(moon);
    rerender({ ...f.props, id: 'venus' });
    expect(result.current).toBeNull();
    expect(f.requests).toHaveLength(2);
    unmount();
    earth.dispose();
    moon.dispose();
  });
  it('survives StrictMode cleanup and releases pending work on unmount', async () => {
    const f = fixture();
    const wrapper = ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>;
    const { result, unmount } = renderHook(() => useSurfaceTexture('earth', 'low'), { wrapper });
    expect(f.requests).toHaveLength(2);
    const stale = new Texture(),
      current = new Texture();
    await act(async () => {
      f.requests[0]!.resolve(stale);
      await flush();
    });
    expect(result.current).toBeNull();
    await act(async () => {
      f.requests[1]!.resolve(current);
      await flush();
    });
    expect(result.current).toBe(current);
    unmount();
    expect(f.requests[1]!.release).toHaveBeenCalledTimes(1);
    stale.dispose();
    current.dispose();
  });
});
