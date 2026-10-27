import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, type BufferGeometry } from 'three';
import { createMainBelt, BELT_MAX_POINTS, BELT_MODEL } from '@core/scale/mainBelt';
import earth from '@data/bodies/earth.json';

const vertex = `
uniform float uTime,uYear,uDpr;
attribute float aOrbit;
varying float vFade;
void main(){
  float angle=uTime*6.28318530718/(uYear*pow(aOrbit,1.5));
  vec3 p=vec3(cos(angle)*position.x-sin(angle)*position.z,position.y,sin(angle)*position.x+cos(angle)*position.z);
  vec4 view=modelViewMatrix*vec4(p,1.0);
  float distance=length(view.xyz);
  vFade=smoothstep(7.0,25.0,distance);
  gl_PointSize=clamp(240.0/max(1.0,distance),1.25,2.6)*uDpr;
  gl_Position=projectionMatrix*view;
}`;
const fragment = `
uniform vec3 uColor;
varying float vFade;
void main(){
  vec2 p=gl_PointCoord*2.0-1.0;
  float edge=1.0-smoothstep(.25,1.0,dot(p,p));
  if(edge<.01) discard;
  gl_FragColor=vec4(uColor*(.6+.4*max(0.0,1.0-length(p+vec2(.35)))),edge*.48*vFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function MainBelt({ visible, clock }: { visible: boolean; clock: MutableRefObject<number> }) {
  const geometry = useRef<BufferGeometry>(null);
  const width = useThree((s) => s.size.width);
  const gl = useThree((s) => s.gl);
  const sample = useMemo(() => createMainBelt(), []);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uYear: { value: earth.orbit.orbitalPeriodDays },
      uDpr: { value: 1 },
      uColor: { value: new Color('#aaa095') },
    }),
    [],
  );
  useLayoutEffect(() => {
    geometry.current?.setDrawRange(0, width < 768 ? 768 : BELT_MAX_POINTS);
  }, [width]);
  useFrame(() => {
    uniforms.uTime.value = clock.current;
    uniforms.uDpr.value = gl.getPixelRatio();
  });
  return (
    <points
      visible={visible}
      frustumCulled={false}
      raycast={() => undefined}
      userData={{ beltModel: BELT_MODEL }}
    >
      <bufferGeometry ref={geometry}>
        <bufferAttribute attach="attributes-position" args={[sample.positions, 3]} />
        <bufferAttribute attach="attributes-aOrbit" args={[sample.axes, 1]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}
