import { useLayoutEffect, useMemo } from 'react';
import { Color, type Vector3, type Texture } from 'three';
import { noiseGLSL, sphereVertex } from '@visual/shaders/noise';
import type { SurfaceQuality } from '@core/assets/AssetManager';
import { useSurfaceTexture } from './useSurfaceTexture';

const colors: Record<string, [string, string]> = {
  earth: ['#315c7c', '#a6b596'],
  jupiter: ['#ba9a78', '#704731'],
  saturn: ['#c7af83', '#887458'],
  mars: ['#ad6240', '#663d2d'],
  venus: ['#c8ab7c', '#8e795a'],
  mercury: ['#91867a', '#5d564f'],
  uranus: ['#91bec1', '#547f86'],
  neptune: ['#376baa', '#213c7c'],
  titan: ['#b79450', '#765a30'],
  io: ['#c8b26a', '#8e6544'],
  europa: ['#d0c3a3', '#84725d'],
  moon: ['#b9b8b4', '#6f6e6b'],
};
const fragment = `
uniform vec3 uColorA, uColorB, uSun;
uniform float uGas;
uniform sampler2D uMap;
uniform bool uHasMap;
varying vec2 vUv;
varying vec3 vPosition, vNormal, vView;
${noiseGLSL}
void main(){
  vec3 p=vPosition;
  float n=fbm(p*18.0);
  float bands=.5+.5*sin(p.y*42.0+noise3(p*7.0)*3.0);
  float pattern=mix(n,bands,uGas);
  vec3 color=mix(uColorB,uColorA,smoothstep(.17,.83,pattern));
  if(uHasMap) color=texture2D(uMap,vUv).rgb;
  float light=max(0.0,dot(p,normalize(uSun)));
  color*=.085+.915*pow(light,.68);
  float rim=pow(1.0-max(0.0,dot(normalize(vNormal),normalize(vView))),4.0);
  color+=uColorA*rim*light*.16;
  gl_FragColor=vec4(color,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function PlanetMaterial({
  id,
  sunDirection,
  quality,
}: {
  id: string;
  sunDirection: Vector3;
  quality: SurfaceQuality;
}) {
  const texture = useSurfaceTexture(id, quality);
  const uniforms = useMemo(() => {
    const pair = colors[id] ?? ['#b1aca3', '#79736b'];
    return {
      uColorA: { value: new Color(pair[0]) },
      uColorB: { value: new Color(pair[1]) },
      uSun: { value: sunDirection },
      uGas: { value: ['jupiter', 'saturn', 'uranus', 'neptune', 'venus', 'titan'].includes(id) ? 1 : 0 },
      uMap: { value: null as Texture | null },
      uHasMap: { value: false },
    };
  }, [id, sunDirection]);
  useLayoutEffect(() => {
    // Three caches the uniform objects at program creation. Keep their identity
    // stable and change values, otherwise an async map is never uploaded.
    uniforms.uMap.value = texture;
    uniforms.uHasMap.value = texture !== null;
  }, [texture, uniforms]);
  return <shaderMaterial vertexShader={sphereVertex} fragmentShader={fragment} uniforms={uniforms} />;
}
