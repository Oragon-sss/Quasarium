import { useLayoutEffect, useMemo } from 'react';
import { Color, Vector2, type Vector3, type Texture } from 'three';
import { hasRingModel, ringModels, ringTransforms, ringProfileUniforms, ringShadowGLSL } from './rings';
import { noiseGLSL } from '@visual/shaders/noise';
import type { SurfaceQuality } from '@core/assets/AssetManager';
import { useSurfaceTexture } from './useSurfaceTexture';
import { surfaceMaps } from './surfaceMaps';
import { illustratedGLSL, supportsIllustration } from './illustratedStyle';
import { earthOpticsGLSL, earthVertex } from './earthOptics';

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
uniform float uRotation;
uniform float uMapOffset;
uniform sampler2D uMap;
uniform bool uHasMap;
uniform bool uMapMonochrome;
uniform bool uInspectionLight;
uniform bool uIllustrated, uEarth;
uniform vec3 uRingNormal;
uniform vec2 uRingBounds;
uniform float uRingStyle;
varying vec2 vUv;
varying vec3 vPosition, vNormal, vView;
${noiseGLSL}
${illustratedGLSL}
${earthOpticsGLSL}
${ringShadowGLSL}
void main(){
  float a=uRotation*6.28318530718;
  vec3 p=vec3(cos(a)*vPosition.x-sin(a)*vPosition.z,vPosition.y,sin(a)*vPosition.x+cos(a)*vPosition.z);
  float n=fbm(p*18.0);
  float bands=.5+.5*sin(p.y*42.0+noise3(p*7.0)*3.0);
  float pattern=mix(n,bands,uGas);
  vec3 color=mix(uColorB,uColorA,smoothstep(.17,.83,pattern));
  // RepeatWrapping handles longitude; fract() would break implicit texture
  // derivatives at the antimeridian and select a blurred mip as a seam.
  if(uHasMap) color=texture2D(uMap,vec2(vUv.x+uRotation+uMapOffset,vUv.y)).rgb;
  float light=max(0.0,dot(vPosition,normalize(uSun)));
  if(uRingStyle>0.0) light*=ringTransmission(vPosition,normalize(uSun),uRingNormal,uRingBounds,uRingStyle);
  if(uIllustrated) {
    color=illustratedSurface(color,p);
    float studio=max(0.0,dot(normalize(vNormal),normalize(vec3(-.6,.75,1.0))));
    float facing=max(0.0,dot(normalize(vNormal),normalize(vView)));
    color*=uInspectionLight ? (.42+.58*pow(max(light,studio*.85),.8))*(.68+.32*pow(facing,.65)) : .18+.82*pow(light,.68);
  } else if(uEarth) color=earthSurface(color,vec2(vUv.x+uRotation+uMapOffset,vUv.y));
  else color*=uInspectionLight ? .55+.45*pow(light,.68) : .085+.915*pow(light,.68);
  float rim=pow(1.0-max(0.0,dot(normalize(vNormal),normalize(vView))),4.0);
  vec3 rimColor=uHasMap && uMapMonochrome ? vec3(.65) : uColorA;
  color+=uIllustrated ? (uEarth ? vec3(.025,.16,.40) : vec3(.12))*rim*.65 : (uEarth ? vec3(0.) : rimColor*rim*light*.16);
  gl_FragColor=vec4(color,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function PlanetMaterial({
  id,
  sunDirection,
  quality,
  rotation,
  inspectionLight,
  illustrated = false,
  ringsVisible = true,
}: {
  id: string;
  sunDirection: Vector3;
  quality: SurfaceQuality;
  rotation: number;
  inspectionLight: boolean;
  illustrated?: boolean;
  ringsVisible?: boolean;
}) {
  const texture = useSurfaceTexture(id, quality);
  const clouds = useSurfaceTexture(id === 'earth' ? 'earth-clouds' : '', quality);
  const water = useSurfaceTexture(id === 'earth' ? 'earth-water' : '', quality);
  const uniforms = useMemo(() => {
    const pair = colors[id] ?? ['#b1aca3', '#79736b'];
    const ring = hasRingModel(id) ? ringModels[id] : null;
    return {
      uColorA: { value: new Color(pair[0]) },
      uColorB: { value: new Color(pair[1]) },
      uSun: { value: sunDirection },
      uGas: { value: ['jupiter', 'saturn', 'uranus', 'neptune', 'venus', 'titan'].includes(id) ? 1 : 0 },
      uMap: { value: null as Texture | null },
      uHasMap: { value: false },
      uCloudMap: { value: null as Texture | null },
      uHasClouds: { value: false },
      uWaterMap: { value: null as Texture | null },
      uHasWater: { value: false },
      uMapMonochrome: { value: surfaceMaps[id]?.monochrome ?? false },
      uRotation: { value: 0 },
      uMapOffset: { value: surfaceMaps[id]?.uvOffset ?? 0 },
      uInspectionLight: { value: false },
      uIllustrated: { value: false },
      uEarth: { value: id === 'earth' },
      uRingNormal: { value: ringTransforms[hasRingModel(id) ? id : 'saturn'].normal },
      ...ringProfileUniforms(id),
      uRingBounds: { value: new Vector2(ring?.inner ?? 0, ring?.outer ?? 0) },
      uRingStyle: { value: ring?.style ?? 0 },
    };
  }, [id, sunDirection]);
  useLayoutEffect(() => {
    // Three caches the uniform objects at program creation. Keep their identity
    // stable and change values, otherwise an async map is never uploaded.
    uniforms.uMap.value = texture;
    uniforms.uHasMap.value = texture !== null;
    uniforms.uCloudMap.value = clouds;
    uniforms.uHasClouds.value = clouds !== null;
    uniforms.uWaterMap.value = water;
    uniforms.uHasWater.value = water !== null;
    uniforms.uRotation.value = rotation / 360;
    uniforms.uInspectionLight.value = inspectionLight;
    uniforms.uIllustrated.value = illustrated && supportsIllustration(id);
    uniforms.uRingStyle.value = ringsVisible && hasRingModel(id) ? ringModels[id].style : 0;
  }, [texture, clouds, water, uniforms, rotation, inspectionLight, illustrated, id, ringsVisible]);
  // The common fragment declares world varyings even for non-Earth branches.
  return <shaderMaterial vertexShader={earthVertex} fragmentShader={fragment} uniforms={uniforms} />;
}
