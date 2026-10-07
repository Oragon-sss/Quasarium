import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

/** Development-only diagnostics, never exposed in the published UI. */
export function SceneDiagnostics() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const timer = useRef({ seconds: 0, frames: 0 });
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const context = gl.getContext();
    const debug = context.getExtension('WEBGL_debug_renderer_info');
    gl.domElement.dataset.renderer = context.getParameter(
      debug ? debug.UNMASKED_RENDERER_WEBGL : context.RENDERER,
    ) as string;
  }, [gl]);
  useFrame((_, delta) => {
    if (!import.meta.env.DEV) return;
    timer.current.seconds += delta;
    timer.current.frames++;
    if (timer.current.seconds < 1) return;
    gl.domElement.dataset.diagnostics = JSON.stringify({
      fps: timer.current.frames / timer.current.seconds,
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      lowQuality: gl.domElement.clientWidth < 768,
    });
    const surfaces: Array<{
      mapped: boolean;
      width: number;
      rotation: number;
      mapOffset: number;
      inspectionLight: boolean;
    }> = [];
    scene.traverse((object) => {
      const mesh = object as unknown as {
        material?: {
          uniforms?: {
            uHasMap?: { value: boolean };
            uRotation?: { value: number };
            uMapOffset?: { value: number };
            uInspectionLight?: { value: boolean };
            uMap?: { value: { image?: { width?: number } } | null };
          };
        };
      };
      const uniforms = mesh.material?.uniforms;
      if (uniforms?.uHasMap)
        surfaces.push({
          mapped: uniforms.uHasMap.value,
          width: uniforms.uMap?.value?.image?.width ?? 0,
          rotation: uniforms.uRotation?.value ?? 0,
          mapOffset: uniforms.uMapOffset?.value ?? 0,
          inspectionLight: uniforms.uInspectionLight?.value ?? false,
        });
    });
    gl.domElement.dataset.surfaces = JSON.stringify(surfaces);
    timer.current = { seconds: 0, frames: 0 };
  });
  return null;
}
