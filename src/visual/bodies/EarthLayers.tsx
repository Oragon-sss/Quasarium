import { useLayoutEffect, useMemo } from 'react';
import { AdditiveBlending, type Texture, type Vector3 } from 'three';
import type { SurfaceQuality } from '@core/assets/AssetManager';
import { cloudSamplingGLSL, earthVertex } from './earthOptics';
import { useSurfaceTexture } from './useSurfaceTexture';
import { noiseGLSL } from '@visual/shaders/noise';

const cloudFragment = `
uniform sampler2D uMap;
uniform bool uHasMap, uInspectionLight;
uniform vec3 uSun;
uniform float uRotation;
varying vec2 vUv;
varying vec3 vWorldNormal, vWorldView;
varying vec3 vPosition;
${noiseGLSL}
${cloudSamplingGLSL}
void main(){
  if(!uHasMap) discard;
  float density=cloudDensity(uMap,vec2(vUv.x+uRotation,vUv.y),vPosition);
  float alpha=smoothstep(.008,.8,pow(density,.65))*.88;
  if(alpha<.003) discard;
  vec3 N=normalize(vWorldNormal), V=normalize(vWorldView);
  float nl=dot(N,normalize(uSun));
  float day=smoothstep(-.07,.13,nl);
  float fill=uInspectionLight ? .16+.32*pow(max(0.,dot(N,V)),.8) : .012;
  vec3 color=vec3(.92,.95,1.)*(fill+.85*max(0.,nl)*day);
  gl_FragColor=vec4(color,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const atmosphereFragment = `
uniform vec3 uSun;
uniform bool uInspectionLight;
varying vec3 vWorldNormal, vWorldView;
void main(){
  vec3 N=normalize(vWorldNormal), V=normalize(vWorldView);
  float mu=max(0.,dot(N,V));
  float day=smoothstep(-.2,.35,dot(N,normalize(uSun)));
  // Thin, light-aware visual shell, not physical multiple scattering.
  float rim=pow(1.-mu,4.5);
  float light=max(day,uInspectionLight ? .24 : .015);
  vec3 tint=mix(vec3(.32,.12,.045),vec3(.065,.24,.56),day);
  gl_FragColor=vec4(tint,rim*light*.56);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Permanent decorative layers; no hit targets, simulation claims or frame allocations. */
export function EarthLayers({
  radius,
  quality,
  sunDirection,
  inspectionLight,
  rotation,
  visible,
}: {
  radius: number;
  quality: SurfaceQuality;
  sunDirection: Vector3;
  inspectionLight: boolean;
  rotation: number;
  visible: boolean;
}) {
  const texture = useSurfaceTexture('earth-clouds', quality);
  const uniforms = useMemo(
    () => ({
      uSun: { value: sunDirection },
      uMap: { value: null as Texture | null },
      uHasMap: { value: false },
      uInspectionLight: { value: false },
      uRotation: { value: 0 },
    }),
    [sunDirection],
  );
  useLayoutEffect(() => {
    uniforms.uMap.value = texture;
    uniforms.uHasMap.value = texture !== null;
    uniforms.uInspectionLight.value = inspectionLight;
    uniforms.uRotation.value = rotation / 360;
  }, [uniforms, texture, inspectionLight, rotation]);
  return (
    <group visible={visible}>
      <mesh userData={{ surfaceBodyId: 'earth-clouds' }} renderOrder={2} raycast={() => null}>
        <sphereGeometry args={[radius * 1.004, 64, 48]} />
        <shaderMaterial
          vertexShader={earthVertex}
          fragmentShader={cloudFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh userData={{ earthAtmosphere: true }} renderOrder={3} raycast={() => null}>
        <sphereGeometry args={[radius * 1.018, 64, 48]} />
        <shaderMaterial
          vertexShader={earthVertex}
          fragmentShader={atmosphereFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
    </group>
  );
}
