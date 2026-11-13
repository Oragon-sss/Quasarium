import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, type Mesh } from 'three';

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
      geometryUuid: string;
      textureUuid: string;
      waterMapped: boolean;
      visible: boolean;
      model: unknown;
      modelTime: number;
    }> = [];
    const rings: Array<{
      body: string;
      style: number;
      inspectionLight: boolean;
      sun: number[];
      visible: boolean;
      bounds: number[];
    }> = [];
    const bodies: Array<{
      id: string;
      x: number;
      y: number;
      uuid: string;
      world: number[];
      lod: unknown;
      radius: unknown;
    }> = [];
    delete gl.domElement.dataset.belt;
    const populations: Array<{
      group: string;
      visible: boolean;
      geometry: string;
      count: number;
      positions: number[];
    }> = [];
    scene.traverse((object) => {
      if (['jupiter', 'saturn'].includes(object.userData.distantMoonFamily as string)) {
        const geometry = (object as Mesh).geometry;
        const active = geometry.getAttribute('aVisible');
        gl.domElement.dataset[
          object.userData.distantMoonFamily === 'saturn' ? 'distantSaturn' : 'distantJupiter'
        ] = JSON.stringify({
          count: active.count,
          active: Array.from(active.array).filter((v) => v > 0).length,
          geometry: geometry.uuid,
        });
      }
      if (typeof object.userData.populationGroup === 'string') {
        const geometry = (object as Mesh).geometry;
        const position = geometry.getAttribute('position');
        populations.push({
          group: object.userData.populationGroup,
          visible: object.visible,
          geometry: geometry.uuid,
          count: geometry.drawRange.count,
          positions: Array.from(position.array.slice(0, 6)),
        });
      }
      if (object.userData.surfaceBodyId === 'haumea') {
        const vertices = (object as Mesh).geometry.getAttribute('position');
        const bounds = [Infinity, Infinity, -Infinity, -Infinity];
        for (let i = 0; i < vertices.count; i++) {
          point.current.fromBufferAttribute(vertices, i).applyMatrix4(object.matrixWorld).project(camera);
          const x = ((point.current.x + 1) * gl.domElement.clientWidth) / 2,
            y = ((1 - point.current.y) * gl.domElement.clientHeight) / 2;
          bounds[0] = Math.min(bounds[0]!, x);
          bounds[1] = Math.min(bounds[1]!, y);
          bounds[2] = Math.max(bounds[2]!, x);
          bounds[3] = Math.max(bounds[3]!, y);
        }
        gl.domElement.dataset.haumeaBounds = JSON.stringify(bounds);
      }
      if (object.userData.beltModel) {
        const belt = object as unknown as {
          geometry: { drawRange: { count: number }; uuid: string };
          material: { uniforms: { uTime: { value: number } } };
        };
        gl.domElement.dataset.belt = JSON.stringify({
          model: object.userData.beltModel,
          visible: object.visible,
          count: belt.geometry.drawRange.count,
          geometry: belt.geometry.uuid,
          time: belt.material.uniforms.uTime.value,
        });
      }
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
        geometry?: { uuid: string };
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
        const vertices = (object as Mesh).geometry.getAttribute('position');
        const bounds = [Infinity, Infinity, -Infinity, -Infinity];
        for (let i = 0; i < vertices.count; i++) {
          point.current.fromBufferAttribute(vertices, i).applyMatrix4(object.matrixWorld).project(camera);
          const x = ((point.current.x + 1) * gl.domElement.clientWidth) / 2;
          const y = ((1 - point.current.y) * gl.domElement.clientHeight) / 2;
          bounds[0] = Math.min(bounds[0]!, x);
          bounds[1] = Math.min(bounds[1]!, y);
          bounds[2] = Math.max(bounds[2]!, x);
          bounds[3] = Math.max(bounds[3]!, y);
        }
        rings.push({
          body: ring.userData.ringModel,
          style: data.uRingStyle.value,
          inspectionLight: data.uInspectionLight.value,
          sun: data.uSun.value.toArray(),
          visible: object.visible,
          bounds,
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
          geometryUuid: mesh.geometry?.uuid ?? '',
          textureUuid: uniforms.uMap?.value?.uuid ?? '',
          waterMapped: uniforms.uHasWater?.value ?? false,
          visible: object.visible,
        });
    });
    gl.domElement.dataset.surfaces = JSON.stringify(surfaces);
    gl.domElement.dataset.rings = JSON.stringify(rings);
    gl.domElement.dataset.bodies = JSON.stringify(bodies);
    gl.domElement.dataset.populations = JSON.stringify(populations);
    timer.current = { seconds: 0, frames: 0 };
  });
  return null;
}
