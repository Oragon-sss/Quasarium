import type { SurfaceQuality } from './AssetManager';

export interface AssetLease<T> {
  ready: Promise<T>;
  release(): void;
}
const tiers: SurfaceQuality[] = ['low', 'medium', 'high'];

/** Owns the visible resource across quality changes, independently of React.
 * Keep its lease until a replacement is ready; superseded asynchronous work
 * cannot publish or release the current resource. Disposal remains the manager's job.
 */
export class ProgressiveAsset<T> {
  private current: { tier: SurfaceQuality; lease: AssetLease<T> } | null = null;
  private pending = new Set<AssetLease<T>>();
  private generation = 0;
  private disposed = false;
  private requested: SurfaceQuality | null = null;

  constructor(
    private readonly acquire: (tier: SurfaceQuality) => AssetLease<T>,
    private readonly publish: (resource: T) => void,
  ) {}

  async select(quality: SurfaceQuality): Promise<void> {
    if (this.disposed || this.requested === quality) return;
    this.requested = quality;
    const generation = ++this.generation;
    this.cancelPending();
    const currentIndex = this.current ? tiers.indexOf(this.current.tier) : -1;
    const targetIndex = tiers.indexOf(quality);
    // First load progressively; upgrades skip tiers already visible. A
    // downgrade requests only its target, retaining the old map until ready.
    const plan = currentIndex >= targetIndex ? [quality] : tiers.slice(currentIndex + 1, targetIndex + 1);
    if (this.current?.tier === quality) return;
    for (const tier of plan) {
      if (this.disposed || generation !== this.generation) return;
      const lease = this.acquire(tier);
      this.pending.add(lease);
      try {
        const resource = await lease.ready;
        this.pending.delete(lease);
        if (this.disposed || generation !== this.generation) {
          lease.release();
          return;
        }
        const previous = this.current;
        this.current = { tier, lease };
        this.publish(resource);
        previous?.lease.release();
      } catch {
        this.pending.delete(lease);
        lease.release();
        // A failed replacement keeps the currently visible resource. A first
        // load may still succeed at another tier; no map remains a valid fallback.
      }
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.generation++;
    this.cancelPending();
    this.current?.lease.release();
    this.current = null;
  }

  private cancelPending(): void {
    for (const lease of this.pending) lease.release();
    this.pending.clear();
  }
}
