import { useEffect, useRef, useState } from 'react';
import { NoColorSpace, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from 'three';
import { AssetManager, type SurfaceQuality } from '@core/assets/AssetManager';
import { ProgressiveAsset } from '@core/assets/ProgressiveAsset';
import { surfaceMaps, surfaceUrl } from './surfaceMaps';

const loader = new TextureLoader();
export function configureSurfaceTexture(texture: Texture, dataMask = false): Texture {
  texture.colorSpace = dataMask ? NoColorSpace : SRGBColorSpace;
  // Longitude is cyclic. ClampToEdge + fract(U) leaves a filtering seam when
  // the antimeridian faces the camera; north/south remain clamped by default.
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = 2;
  return texture;
}
export const surfaceAssets = new AssetManager<Texture>(async (url) => {
  return configureSurfaceTexture(await loader.loadAsync(url), url.includes('/earth-water-'));
});

/** Low first; the current map stays visible until a replacement is ready.
 * Failed replacements keep that map; if no tier loads, use the procedural fallback.
 */
export function useSurfaceTexture(id: string, quality: SurfaceQuality): Texture | null {
  const [loaded, setLoaded] = useState<{ id: string; texture: Texture } | null>(null);
  const session = useRef<ProgressiveAsset<Texture> | null>(null);
  useEffect(() => {
    setLoaded(null);
    if (!surfaceMaps[id]) return;
    const created = new ProgressiveAsset<Texture>(
      (tier) => surfaceAssets.acquire(surfaceUrl(id, tier)),
      (texture) => setLoaded({ id, texture }),
    );
    session.current = created;
    return () => {
      created.dispose();
      if (session.current === created) session.current = null;
    };
  }, [id]);
  useEffect(() => {
    void session.current?.select(quality);
  }, [id, quality]);
  return loaded?.id === id ? loaded.texture : null;
}
