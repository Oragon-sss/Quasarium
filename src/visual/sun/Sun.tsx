import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Group, Texture } from 'three';
import { noiseGLSL, sphereVertex } from '@visual/shaders/noise';
import preset from './approved-preset.json';
import type { SurfaceQuality } from '@core/assets/AssetManager';
import { useSurfaceTexture } from '@visual/bodies/useSurfaceTexture';
import { SolarActivity } from './SolarActivity';

const surfaceFragment = `
uniform float uTime, uScale, uActivity, uLimb, uLow;
uniform sampler2D uMap;
uniform bool uHasMap;
varying vec2 vUv;
varying vec3 vPosition, vNormal, vView;
${noiseGLSL}
void main() {
  vec3 p=vPosition + vec3(0.0,uTime*.035,0.0);
  float grain=noise3(p*uScale);
  float fine=noise3(p*uScale*2.8);
  float field=uLow>0.5 ? noise3(p*7.0) : fbm(p*8.0);
  float cells=smoothstep(0.16,0.85,grain);
  float spots=pow(max(0.0,dot(p,normalize(vec3(.6,.3,.7)))),85.0)
    +.7*pow(max(0.0,dot(p,normalize(vec3(-.4,-.25,.85)))),110.0);
  spots*=smoothstep(.2,.65,noise3(p*35.0))*uActivity;
  float faculae=pow(field,3.0)*.8;
  vec3 color=mix(vec3(.52,.055,.009),vec3(1.0,.53,.12),.36+.52*cells);
  color+=vec3(.17,.095,.027)*(fine+faculae);
  color*=1.0-.88*clamp(spots,0.0,1.0);
  if(uHasMap) color=texture2D(uMap,vUv).rgb*1.25*(.985+.03*grain);
  float mu=max(0.0,dot(normalize(vNormal),normalize(vView)));
  color*=1.0-uLimb*(1.0-pow(mu,.6));
  color+=vec3(.55,.10,.008)*pow(1.0-mu,14.0)*(.35+.65*grain);
  gl_FragColor=vec4(color,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function Sun({
  radius,
  reducedMotion,
  quality,
}: {
  radius: number;
  reducedMotion: boolean;
  quality?: SurfaceQuality;
}) {
  const low = useThree((state) => state.size.width < 768) || quality === 'low';
  const sphere = useRef<Group>(null);
  const texture = useSurfaceTexture('sun', quality ?? (low ? 'medium' : 'high'));
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScale: { value: preset.granulationScale },
      uActivity: { value: preset.activityStrength },
      uLimb: { value: preset.limbDarkening },
      uLow: { value: 0 },
      uMap: { value: null as Texture | null },
      uHasMap: { value: false },
    }),
    [],
  );
  useLayoutEffect(() => {
    uniforms.uMap.value = texture;
    uniforms.uHasMap.value = texture !== null;
    uniforms.uLow.value = low ? 1 : 0;
    uniforms.uScale.value = low ? preset.mobile.granulationScale : preset.granulationScale;
  }, [texture, low, uniforms]);
  useFrame((_, delta) => {
    if (!reducedMotion && sphere.current)
      sphere.current.rotation.y += delta * preset.rotationRadiansPerSecond;
    if (!reducedMotion) uniforms.uTime.value += delta * 0.015;
  });
  return (
    <group ref={sphere}>
      <mesh userData={{ surfaceBodyId: 'sun' }}>
        <sphereGeometry args={[radius, low ? 40 : 64, low ? 28 : 48]} />
        <shaderMaterial vertexShader={sphereVertex} fragmentShader={surfaceFragment} uniforms={uniforms} />
      </mesh>
      <SolarActivity radius={radius} low={low} time={uniforms} />
    </group>
  );
}
