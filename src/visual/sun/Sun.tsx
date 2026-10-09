import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Mesh, ShaderMaterial } from 'three';
import { noiseGLSL, sphereVertex } from '@visual/shaders/noise';
import preset from './approved-preset.json';
import type { SurfaceQuality } from '@core/assets/AssetManager';

const surfaceFragment = `
uniform float uTime, uScale, uActivity, uLimb, uLow;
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
  float mu=max(0.0,dot(normalize(vNormal),normalize(vView)));
  color*=1.0-uLimb*(1.0-pow(mu,.6));
  color+=vec3(.55,.10,.008)*pow(1.0-mu,14.0)*(.35+.65*grain);
  gl_FragColor=vec4(color,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const coronaVertex = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const coronaFragment = `
uniform float uStrength;
varying vec2 vUv;
void main() {
  vec2 p=(vUv-.5)*2.0; float r=length(p); float a=atan(p.y,p.x);
  float disk=.455;
  float angle=sin(a*3.0+.4)*.5+sin(a*7.0)*.2;
  float halo=exp(-max(0.0,r-disk)*18.0)*(.65+.35*angle);
  halo*=smoothstep(disk-.02,disk+.025,r)*(1.0-smoothstep(.82,1.0,r));
  float arc=exp(-pow((r-(.495+.052*sin(a*12.0)))*90.0,2.0));
  float local=pow(max(0.0,cos(a-.6)),100.0)+pow(max(0.0,cos(a-3.6)),130.0);
  vec3 warm=vec3(1.0,.38,.055);
  float outer=smoothstep(.59,.85,r)*max(0.0,sin(a+.8));
  vec3 color=mix(warm,vec3(.42,.12,.67),outer*.45);
  float alpha=clamp(halo*uStrength+arc*local*.72,0.0,.7);
  gl_FragColor=vec4(color,alpha);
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
  const sphere = useRef<Mesh>(null);
  const corona = useRef<Mesh>(null);
  const surface = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScale: { value: low ? preset.mobile.granulationScale : preset.granulationScale },
      uActivity: { value: preset.activityStrength },
      uLimb: { value: preset.limbDarkening },
      uLow: { value: low ? 1 : 0 },
    }),
    [low],
  );
  const haloUniforms = useMemo(
    () => ({ uStrength: { value: low ? preset.mobile.coronaStrength : preset.coronaStrength } }),
    [low],
  );
  useFrame(({ camera }, delta) => {
    if (corona.current) corona.current.quaternion.copy(camera.quaternion);
    if (!reducedMotion && sphere.current)
      sphere.current.rotation.y += delta * preset.rotationRadiansPerSecond;
    if (surface.current && !reducedMotion) uniforms.uTime.value += delta * 0.015;
  });
  return (
    <>
      <mesh ref={sphere}>
        <sphereGeometry args={[radius, low ? 40 : 64, low ? 28 : 48]} />
        <shaderMaterial
          ref={surface}
          vertexShader={sphereVertex}
          fragmentShader={surfaceFragment}
          uniforms={uniforms}
        />
      </mesh>
      <mesh ref={corona} raycast={() => null}>
        <planeGeometry args={[radius * 4.4, radius * 4.4]} />
        <shaderMaterial
          vertexShader={coronaVertex}
          fragmentShader={coronaFragment}
          uniforms={haloUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  );
}
