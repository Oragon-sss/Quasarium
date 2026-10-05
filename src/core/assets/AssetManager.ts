/** Shared asynchronous resources, independent of React and of the renderer.
 * A lease keeps the resource alive. Late completions after unmount are disposed,
 * and a grace period avoids GPU churn during route transitions / StrictMode.
 */
export class AssetManager<T extends { dispose(): void }> {
  private readonly entries = new Map<
    string,
    {
      refs: number;
      promise: Promise<T>;
      value?: T;
      timer?: ReturnType<typeof setTimeout>;
    }
  >();

  constructor(
    private readonly load: (url: string) => Promise<T>,
    private readonly graceMs = 3000,
  ) {}

  acquire(url: string): { ready: Promise<T>; release(): void } {
    let entry = this.entries.get(url);
    if (!entry) {
      const promise = Promise.resolve().then(() => this.load(url));
      entry = { refs: 0, promise };
      this.entries.set(url, entry);
      const created = entry;
      void promise.then(
        (value) => {
          if (this.entries.get(url) !== created) value.dispose();
          else created.value = value;
        },
        () => {
          if (this.entries.get(url) === created) this.entries.delete(url);
        },
      );
    }
    if (entry.timer) clearTimeout(entry.timer);
    entry.refs += 1;
    const retained = entry;
    let released = false;
    return {
      ready: entry.promise,
      release: () => {
        if (released) return;
        released = true;
        retained.refs -= 1;
        if (retained.refs === 0)
          retained.timer = setTimeout(() => {
            if (retained.refs !== 0 || this.entries.get(url) !== retained) return;
            this.entries.delete(url);
            retained.value?.dispose();
          }, this.graceMs);
      },
    };
  }

  get size(): number {
    return this.entries.size;
  }
}

export type SurfaceQuality = 'low' | 'medium' | 'high';

/** Small markers don't request 4K. Mobile caps at 2K; high has hysteresis. */
export function surfaceQuality(
  diameterPx: number,
  mobile: boolean,
  previous: SurfaceQuality = 'low',
): SurfaceQuality {
  if (!mobile && diameterPx >= (previous === 'high' ? 180 : 220)) return 'high';
  if (diameterPx >= (previous !== 'low' ? 64 : 80)) return 'medium';
  return 'low';
}
