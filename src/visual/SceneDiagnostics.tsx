import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';

/** Development-only diagnostics, never exposed in the published UI. */
export function SceneDiagnostics() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const timer = useRef({ seconds: 0, frames: 0 });
  const point = useRef(new Vector3());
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
    gl.domElement.dataset.camera = JSON.stringify({
      position: camera.position.toArray(),
      quaternion: camera.quaternion.toArray(),
    });
    const surfaces: Array<{
      id: string | null;
      mapped: boolean;
      width: number;
      rotation: number;
      mapOffset: number;
      inspectionLight: boolean;
      illustrated: boolean;
      materialUuid: string;
      textureUuid: string;
      waterMapped: boolean;
      model: unknown;
      modelTime: number;
    }> = [];
    const rings: Array<{ body: string; style: number; inspectionLight: boolean; sun: number[] }> = [];
    const bodies: Array<{
      id: string;
      x: number;
      y: number;
      uuid: string;
      world: number[];
      lod: unknown;
      radius: unknown;
    }> = [];
    scene.traverse((object) => {
      if (typeof object.userData.atlasBodyId === 'string') {
        object.getWorldPosition(point.current);
        const world = point.current.toArray();
        object.getWorldPosition(point.current).project(camera);
        bodies.push({
          id: object.userData.atlasBodyId,
          x: ((point.current.x + 1) * gl.domElement.clientWidth) / 2,
          y: ((1 - point.current.y) * gl.domElement.clientHeight) / 2,
          uuid: object.uuid,
          world,
          lod: object.userData.geometryLOD,
          radius: object.userData.sceneRadius,
        });
      }
      const mesh = object as unknown as {
        material?: {
          uuid?: string;
          uniforms?: {
            uHasMap?: { value: boolean };
            uTime?: { value: number };
            uHasWater?: { value: boolean };
            uRotation?: { value: number };
            uMapOffset?: { value: number };
            uInspectionLight?: { value: boolean };
            uIllustrated?: { value: boolean };
            uMap?: { value: { uuid?: string; image?: { width?: number } } | null };
          };
        };
      };
      const uniforms = mesh.material?.uniforms;
      const ring = object as unknown as {
        userData: { ringModel?: string };
        material?: {
          uniforms?: {
            uRingStyle: { value: number };
            uInspectionLight: { value: boolean };
            uSun: { value: { toArray(): number[] } };
          };
        };
      };
      if (ring.userData.ringModel && ring.material?.uniforms) {
        const data = ring.material.uniforms;
        rings.push({
          body: ring.userData.ringModel,
          style: data.uRingStyle.value,
          inspectionLight: data.uInspectionLight.value,
          sun: data.uSun.value.toArray(),
        });
      }
      if (uniforms && (uniforms.uHasMap || object.userData.surfaceModel))
        surfaces.push({
          id: typeof object.userData.surfaceBodyId === 'string' ? object.userData.surfaceBodyId : null,
          mapped: uniforms.uHasMap?.value ?? false,
          model: object.userData.surfaceModel ?? null,
          modelTime: uniforms.uTime?.value ?? 0,
          width: uniforms.uMap?.value?.image?.width ?? 0,
          rotation: uniforms.uRotation?.value ?? 0,
          mapOffset: uniforms.uMapOffset?.value ?? 0,
          inspectionLight: uniforms.uInspectionLight?.value ?? false,
          illustrated: uniforms.uIllustrated?.value ?? false,
          materialUuid: mesh.material?.uuid ?? '',
          textureUuid: uniforms.uMap?.value?.uuid ?? '',
          waterMapped: uniforms.uHasWater?.value ?? false,
        });
    });
    gl.domElement.dataset.surfaces = JSON.stringify(surfaces);
    gl.domElement.dataset.rings = JSON.stringify(rings);
    gl.domElement.dataset.bodies = JSON.stringify(bodies);
    timer.current = { seconds: 0, frames: 0 };
  });
  return null;
}
