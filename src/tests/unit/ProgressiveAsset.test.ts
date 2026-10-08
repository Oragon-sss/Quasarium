import { describe, expect, it, vi } from 'vitest';
import { ProgressiveAsset, type AssetLease } from '@core/assets/ProgressiveAsset';
import type { SurfaceQuality } from '@core/assets/AssetManager';

function fixture() {
  const requests: Array<{
    tier: SurfaceQuality;
    lease: AssetLease<string>;
    resolve(value: string): void;
    reject(error: Error): void;
  }> = [];
  const publish = vi.fn();
  const asset = new ProgressiveAsset<string>((tier) => {
    let resolve!: (value: string) => void, reject!: (error: Error) => void;
    const ready = new Promise<string>((yes, no) => {
      resolve = yes;
      reject = no;
    });
    let released = false;
    const releasedOnce = vi.fn();
    const lease = {
      ready,
      release: () => {
        if (!released) {
          released = true;
          releasedOnce();
        }
      },
      releasedOnce,
    };
    requests.push({ tier, lease, resolve, reject });
    return lease;
  }, publish);
  return { asset, requests, publish };
}
const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('progressive resource ownership', () => {
  it('loads progressively initially, without requesting the same visible tier on upgrade', async () => {
    const f = fixture();
    const low = f.asset.select('low');
    f.requests[0]!.resolve('low');
    await low;
    const high = f.asset.select('high');
    expect(f.requests.map((r) => r.tier)).toEqual(['low', 'medium']);
    expect(f.publish.mock.calls).toEqual([['low']]);
    f.requests[1]!.resolve('medium');
    await flush();
    expect(f.requests.map((r) => r.tier)).toEqual(['low', 'medium', 'high']);
    f.requests[2]!.resolve('high');
    await high;
    expect(f.publish.mock.calls).toEqual([['low'], ['medium'], ['high']]);
    f.asset.dispose();
  });
  it('keeps the visible lease until a replacement finishes, including downgrade failure', async () => {
    const f = fixture();
    const high = f.asset.select('high');
    f.requests[0]!.resolve('low');
    await flush();
    f.requests[1]!.resolve('medium');
    await flush();
    f.requests[2]!.resolve('high');
    await high;
    const visible = f.requests[2]!.lease;
    const release = vi.spyOn(visible, 'release');
    const down = f.asset.select('medium');
    expect(f.requests.map((r) => r.tier)).toEqual(['low', 'medium', 'high', 'medium']);
    expect(release).not.toHaveBeenCalled();
    f.requests[3]!.reject(new Error('offline'));
    await down;
    expect(f.publish).toHaveBeenLastCalledWith('high');
    expect(release).not.toHaveBeenCalled();
    f.asset.dispose();
    expect(release).toHaveBeenCalledTimes(1);
  });
  it('ignores an obsolete upgrade after a quality reversal', async () => {
    const f = fixture();
    const low = f.asset.select('low');
    f.requests[0]!.resolve('low');
    await low;
    const high = f.asset.select('high');
    await f.asset.select('low');
    f.requests[1]!.resolve('obsolete-medium');
    await high;
    expect(f.publish.mock.calls).toEqual([['low']]);
    expect(f.requests.map((r) => r.tier)).toEqual(['low', 'medium']);
    f.asset.dispose();
  });
  it('does not publish late completions after disposal', async () => {
    const f = fixture();
    const load = f.asset.select('high');
    const release = vi.spyOn(f.requests[0]!.lease, 'release');
    f.asset.dispose();
    f.requests[0]!.resolve('late');
    await load;
    expect(f.publish).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalled();
    await f.asset.select('medium');
    expect(f.requests).toHaveLength(1);
  });
  it('continues past a missing first tier and retains a successful fallback', async () => {
    const f = fixture();
    const load = f.asset.select('high');
    f.requests[0]!.reject(new Error('missing low'));
    await flush();
    f.requests[1]!.resolve('medium');
    await flush();
    f.requests[2]!.reject(new Error('missing high'));
    await load;
    expect(f.publish.mock.calls).toEqual([['medium']]);
    f.asset.dispose();
  });
  it('deduplicates repeated selection while pending or already visible', async () => {
    const f = fixture();
    const load = f.asset.select('low');
    await f.asset.select('low');
    expect(f.requests).toHaveLength(1);
    f.requests[0]!.resolve('low');
    await load;
    await f.asset.select('low');
    expect(f.requests).toHaveLength(1);
    f.asset.dispose();
    f.asset.dispose();
  });
});
