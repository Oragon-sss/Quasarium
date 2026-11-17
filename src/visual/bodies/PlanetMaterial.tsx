import { useLayoutEffect, useMemo } from 'react';
import { Color, Vector2, Vector4, type Vector3, type Texture } from 'three';
import { hasRingModel, ringModels, ringTransforms, ringProfileUniforms, ringShadowGLSL } from './rings';
import { noiseGLSL } from '@visual/shaders/noise';
import type { SurfaceQuality } from '@core/assets/AssetManager';
import { useSurfaceTexture } from './useSurfaceTexture';
import { surfaceMaps } from './surfaceMaps';
import { illustratedGLSL, supportsIllustration } from './illustratedStyle';
import { earthOpticsGLSL, earthVertex } from './earthOptics';
import { proceduralGLSL, styleCode, surfaceStyleOf } from './surfaceStyles';

const fragment = `
uniform vec3 uColorA, uColorB, uSun;
uniform float uStyle;
uniform float uRotation;
uniform float uMapOffset;
uniform sampler2D uMap;
uniform bool uHasMap;
uniform bool uMapMonochrome;
uniform bool uMapTint;
uniform vec2 uSouthFade;
uniform bool uInspectionLight;
uniform bool uIllustrated, uEarth;
uniform vec3 uRingNormal;
uniform vec2 uRingBounds;
uniform float uRingStyle;
// Solar eclipse teaching mode: Sun and Moon in Earth radii, Earth at the origin.
uniform bool uEclipseOn;
uniform vec4 uEclipseSun, uEclipseMoon;
varying vec2 vUv;
varying vec3 vPosition, vNormal, vView;
${noiseGLSL}
${proceduralGLSL}
${illustratedGLSL}
${earthOpticsGLSL}
${ringShadowGLSL}
// Share of the Sun's disc visible from surface point p (Earth radii), the
// overlap of two discs on the sky. atan2(|a×b|, a·b) keeps tiny angles exact.
float sunVisibility(vec3 p){
  vec3 ds=uEclipseSun.xyz-p, dm=uEclipseMoon.xyz-p;
  if(dot(ds,dm)<=0.0) return 1.0;
  float rs=asin(clamp(uEclipseSun.w/length(ds),0.0,1.0));
  float rm=asin(clamp(uEclipseMoon.w/length(dm),0.0,1.0));
  vec3 a=normalize(ds), b=normalize(dm);
  float d=atan(length(cross(a,b)),dot(a,b));
  if(d>=rs+rm) return 1.0;
  if(d<=abs(rs-rm)) return rm>=rs ? 0.0 : 1.0-(rm*rm)/(rs*rs);
  float a1=rs*rs*acos(clamp((d*d+rs*rs-rm*rm)/(2.0*d*rs),-1.0,1.0));
  float a2=rm*rm*acos(clamp((d*d+rm*rm-rs*rs)/(2.0*d*rm),-1.0,1.0));
  float a3=0.5*sqrt(max(0.0,(-d+rs+rm)*(d+rs-rm)*(d-rs+rm)*(d+rs+rm)));
  return clamp(1.0-(a1+a2-a3)/(3.14159265*rs*rs),0.0,1.0);
}
void main(){
  float a=uRotation*6.28318530718;
  vec3 p=vec3(cos(a)*vPosition.x-sin(a)*vPosition.z,vPosition.y,sin(a)*vPosition.x+cos(a)*vPosition.z);
  vec3 color=proceduralSurface(uStyle,p,uColorA,uColorB);
  // RepeatWrapping handles longitude; fract() would break implicit texture
  // derivatives at the antimeridian and select a blurred mip as a seam.
  if(uHasMap) {
    vec2 mapUv=vec2(vUv.x+uRotation+uMapOffset,vUv.y);
    vec3 observed=texture2D(uMap,mapUv).rgb;
    float lum=dot(observed,vec3(.299,.587,.114));
    // No-data pixels are stored as pure black; show the disclosed model there
    // instead of a black hole. A blurred mip next to the sharp sample tells how
    // close the imaging edge is, so the model fades in softly instead of along
    // a ragged, smeared seam. Genuinely dark terrain keeps ratio ~1.
    float blurred=dot(texture2D(uMap,mapUv,5.0).rgb,vec3(.299,.587,.114));
    float coverage=smoothstep(.004,.02,lum)*smoothstep(.3,.8,blurred/max(lum,.04));
    if(uSouthFade.x>uSouthFade.y) coverage*=smoothstep(uSouthFade.y,uSouthFade.x,vUv.y);
    if(uMapTint) {
      // Measured brightness through a palette ramp: dark red-brown, tan, cream.
      // Thresholds are in linear light (the map is decoded from sRGB).
      observed=mix(uColorB*.15,uColorB,smoothstep(0.0,.16,lum));
      observed=mix(observed,uColorA,smoothstep(.16,.5,lum));
      observed=mix(observed,vec3(1.0,.98,.95),smoothstep(.5,.85,lum)*.5);
    }
    // Gap fill: mostly the flat palette, a faint trace of the procedural pattern.
    vec3 fill=mix(mix(uColorB,uColorA,.42+.22*fbm(p*1.7)),color,.3);
    if(uMapMonochrome) fill=vec3(dot(fill,vec3(.299,.587,.114)));
    color=mix(fill,observed,uEarth ? 1.0 : coverage);
  }
  float light=max(0.0,dot(vPosition,normalize(uSun)));
  if(uRingStyle>0.0) light*=ringTransmission(vPosition,normalize(uSun),uRingNormal,uRingBounds,uRingStyle);
  if(uIllustrated) {
    color=illustratedSurface(color,p);
    float studio=max(0.0,dot(normalize(vNormal),normalize(vec3(-.6,.75,1.0))));
    float facing=max(0.0,dot(normalize(vNormal),normalize(vView)));
    color*=uInspectionLight ? (.42+.58*pow(max(light,studio*.85),.8))*(.68+.32*pow(facing,.65)) : .18+.82*pow(light,.68);
  } else if(uEarth) color=earthSurface(color,vec2(vUv.x+uRotation+uMapOffset,vUv.y));
  else color*=uInspectionLight ? .55+.45*pow(light,.68) : .085+.915*pow(light,.68);
  if(!uEarth && uStyle>2.5) color*=mix(.62,1.0,pow(max(0.0,dot(normalize(vNormal),normalize(vView))),.45));
  float rim=pow(1.0-max(0.0,dot(normalize(vNormal),normalize(vView))),4.0);
  vec3 rimColor=uHasMap && uMapMonochrome ? vec3(.65) : uColorA;
  color+=uIllustrated ? (uEarth ? vec3(.025,.16,.40) : vec3(.12))*rim*.65 : (uEarth ? vec3(0.) : rimColor*rim*light*.16);
  if(uEclipseOn){
    vec3 surface=normalize(vWorldNormal);
    float day=smoothstep(-0.03,0.12,dot(surface,normalize(uEclipseSun.xyz)));
    // Umbra goes almost night-dark; the penumbra dims with the covered share.
    color*=mix(1.0,mix(0.07,1.0,sunVisibility(surface)),day);
  }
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
  observedMap = true,
  eclipse,
}: {
  id: string;
  sunDirection: Vector3;
  quality: SurfaceQuality;
  rotation: number;
  inspectionLight: boolean;
  illustrated?: boolean;
  ringsVisible?: boolean;
  /** False draws the disclosed procedural model even when a stored map exists. */
  observedMap?: boolean;
  /** Eclipse page only: live Sun/Moon (xyz in Earth radii, w = radius); updated in place. */
  eclipse?: { sun: Vector4; moon: Vector4 };
}) {
  const texture = useSurfaceTexture(observedMap ? id : '', quality);
  const clouds = useSurfaceTexture(id === 'earth' ? 'earth-clouds' : '', quality);
  const water = useSurfaceTexture(id === 'earth' ? 'earth-water' : '', quality);
  const uniforms = useMemo(() => {
    const pair = surfaceStyleOf(id).colors;
    const ring = hasRingModel(id) ? ringModels[id] : null;
    return {
      uColorA: { value: new Color(pair[0]) },
      uColorB: { value: new Color(pair[1]) },
      uSun: { value: sunDirection },
      uStyle: { value: styleCode(id) },
      uMap: { value: null as Texture | null },
      uHasMap: { value: false },
      uCloudMap: { value: null as Texture | null },
      uHasClouds: { value: false },
      uWaterMap: { value: null as Texture | null },
      uHasWater: { value: false },
      uMapMonochrome: { value: (surfaceMaps[id]?.monochrome ?? false) && !surfaceMaps[id]?.tint },
      uMapTint: { value: surfaceMaps[id]?.tint ?? false },
      uSouthFade: {
        value: new Vector2(
          ...((surfaceMaps[id]?.southFade ?? [0, 0]).map((lat) => 0.5 + lat / 180) as [number, number]),
        ),
      },
      uRotation: { value: 0 },
      uMapOffset: { value: surfaceMaps[id]?.uvOffset ?? 0 },
      uInspectionLight: { value: false },
      uIllustrated: { value: false },
      uEarth: { value: id === 'earth' },
      uRingNormal: { value: ringTransforms[hasRingModel(id) ? id : 'saturn'].normal },
      ...ringProfileUniforms(id),
      uRingBounds: { value: new Vector2(ring?.inner ?? 0, ring?.outer ?? 0) },
      uRingStyle: { value: ring?.style ?? 0 },
      uEclipseOn: { value: Boolean(eclipse) },
      uEclipseSun: { value: eclipse?.sun ?? new Vector4() },
      uEclipseMoon: { value: eclipse?.moon ?? new Vector4() },
    };
  }, [id, sunDirection, eclipse]);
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
