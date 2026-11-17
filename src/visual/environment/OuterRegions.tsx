import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, BackSide, Color, SphereGeometry, type BufferGeometry } from 'three';
import {
  createKuiperBelt,
  createOortCloud,
  heliosphereRadius,
  KUIPER_MAX_POINTS,
  OORT_MAX_POINTS,
} from '@core/scale/outerRegions';
import earth from '@data/bodies/earth.json';

const pointFragment = `
uniform vec3 uColor;
uniform float uAlpha;
varying float vFade;
void main(){
  vec2 p=gl_PointCoord*2.0-1.0;
  float edge=1.0-smoothstep(.2,1.0,dot(p,p));
  if(edge<.01) discard;
  gl_FragColor=vec4(uColor,edge*uAlpha*vFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const kuiperVertex = `
uniform float uTime,uYear,uDpr;
attribute float aOrbit;
varying float vFade;
void main(){
  float angle=uTime*6.28318530718/(uYear*pow(aOrbit,1.5));
  vec3 p=vec3(cos(angle)*position.x-sin(angle)*position.z,position.y,sin(angle)*position.x+cos(angle)*position.z);
  vec4 view=modelViewMatrix*vec4(p,1.0);
  float d=length(view.xyz);
  vFade=smoothstep(20.0,80.0,d);
  gl_PointSize=clamp(2600.0/max(1.0,d),1.6,3.0)*uDpr;
  gl_Position=projectionMatrix*view;
}`;

const oortVertex = `
uniform float uDpr,uTime;
varying float vFade;
void main(){
  vec4 view=modelViewMatrix*vec4(position,1.0);
  float d=length(view.xyz);
  // Gentle twinkle so the shell reads as a swarm, not as background stars.
  vFade=(.7+.3*sin(uTime*.8+dot(position,vec3(.013,.007,.011))*40.0))*smoothstep(60.0,240.0,d);
  gl_PointSize=clamp(30000.0/max(1.0,d),5.0,12.0)*uDpr;
  gl_Position=projectionMatrix*view;
}`;

const bubbleVertex = `
varying vec3 vN, vV;
void main(){
  vec4 world=modelMatrix*vec4(position,1.0);
  vN=normalize(mat3(modelMatrix)*normal);
  vV=normalize(cameraPosition-world.xyz);
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const bubbleFragment = `
uniform vec3 uColor;
varying vec3 vN, vV;
void main(){
  float mu=abs(dot(normalize(vN),normalize(vV)));
  float rim=pow(1.0-mu,5.0);
  gl_FragColor=vec4(uColor*rim*.32,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function OuterRegions({
  kuiper,
  heliosphere,
  oort,
  clock,
}: {
  kuiper: boolean;
  heliosphere: boolean;
  oort: boolean;
  clock: MutableRefObject<number>;
}) {
  const kuiperGeometry = useRef<BufferGeometry>(null);
  const oortGeometry = useRef<BufferGeometry>(null);
  const width = useThree((s) => s.size.width);
  const gl = useThree((s) => s.gl);
  const belt = useMemo(() => createKuiperBelt(), []);
  const cloud = useMemo(() => createOortCloud(), []);
  const bubble = useMemo(() => new SphereGeometry(heliosphereRadius(), 64, 40), []);
  useEffect(() => () => bubble.dispose(), [bubble]);

  const kuiperUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uYear: { value: earth.orbit.orbitalPeriodDays },
      uDpr: { value: 1 },
      uColor: { value: new Color('#b7cbea') },
      uAlpha: { value: 0.75 },
    }),
    [],
  );
  const oortUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDpr: { value: 1 },
      uColor: { value: new Color('#cfe0ff') },
      uAlpha: { value: 0.38 },
    }),
    [],
  );
  const bubbleUniforms = useMemo(() => ({ uColor: { value: new Color('#6f8dff') } }), []);

  useLayoutEffect(() => {
    kuiperGeometry.current?.setDrawRange(0, width < 768 ? 1000 : KUIPER_MAX_POINTS);
    oortGeometry.current?.setDrawRange(0, width < 768 ? 700 : OORT_MAX_POINTS);
  }, [width]);
  useFrame((_, delta) => {
    kuiperUniforms.uTime.value = clock.current;
    kuiperUniforms.uDpr.value = gl.getPixelRatio();
    oortUniforms.uDpr.value = gl.getPixelRatio();
    oortUniforms.uTime.value += delta;
  });

  return (
    <group userData={{ outerRegions: true }}>
      <points
        visible={kuiper}
        frustumCulled={false}
        raycast={() => undefined}
        userData={{ region: 'kuiper' }}
      >
        <bufferGeometry ref={kuiperGeometry}>
          <bufferAttribute attach="attributes-position" args={[belt.positions, 3]} />
          <bufferAttribute attach="attributes-aOrbit" args={[belt.axes, 1]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={kuiperVertex}
          fragmentShader={pointFragment}
          uniforms={kuiperUniforms}
          transparent
          depthWrite={false}
        />
      </points>
      <mesh
        geometry={bubble}
        visible={heliosphere}
        raycast={() => undefined}
        userData={{ region: 'heliosphere' }}
      >
        <shaderMaterial
          vertexShader={bubbleVertex}
          fragmentShader={bubbleFragment}
          uniforms={bubbleUniforms}
          transparent
          depthWrite={false}
          side={BackSide}
          blending={AdditiveBlending}
        />
      </mesh>
      <points visible={oort} frustumCulled={false} raycast={() => undefined} userData={{ region: 'oort' }}>
        <bufferGeometry ref={oortGeometry}>
          <bufferAttribute attach="attributes-position" args={[cloud.positions, 3]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={oortVertex}
          fragmentShader={pointFragment}
          uniforms={oortUniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}
