import { useEffect, useState } from 'react';
import { SRGBColorSpace, TextureLoader, type Texture } from 'three';
import { AssetManager, type SurfaceQuality } from '@core/assets/AssetManager';
import { surfaceMaps, surfaceUrl } from './surfaceMaps';

const loader = new TextureLoader();
export const surfaceAssets = new AssetManager<Texture>(async (url) => {
  const texture = await loader.loadAsync(url);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
});

/** Low first; previous level stays visible until upgrade finishes. On any
 * failed request continue with a lower tier, then the procedural material.
 */
export function useSurfaceTexture(id: string, quality: SurfaceQuality): Texture | null {
  const [loaded, setLoaded] = useState<{ id: string; texture: Texture } | null>(null);
  useEffect(() => {
    setLoaded(null);
    if (!surfaceMaps[id]) return;
    let active = true;
    const leases: Array<ReturnType<typeof surfaceAssets.acquire>> = [];
    const tiers: SurfaceQuality[] =
      quality === 'high' ? ['low', 'medium', 'high'] : quality === 'medium' ? ['low', 'medium'] : ['low'];
    void (async () => {
      for (const tier of tiers) {
        if (!active) break;
        const lease = surfaceAssets.acquire(surfaceUrl(id, tier));
        leases.push(lease);
        try {
          const texture = await lease.ready;
          if (active) {
            setLoaded({ id, texture });
            for (const previous of leases) if (previous !== lease) previous.release();
          }
        } catch {
          // A missing asset must not tear down the scene. A lower level or
          // the procedural placeholder remains valid and deliberately labelled.
        }
      }
    })();
    return () => {
      active = false;
      leases.forEach((lease) => lease.release());
    };
  }, [id, quality]);
  return loaded?.id === id ? loaded.texture : null;
}
