import { useMemo, useRef, useLayoutEffect, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, type BufferGeometry, type BufferAttribute } from 'three';
import {
  POPULATION_GROUPS,
  POPULATION_COLORS,
  populationSamples,
  updatePopulationPositions,
  type PopulationGroup,
} from '@core/scale/smallBodyPopulations';

const vertex = `uniform float uDpr; varying float vFade;
void main(){vec4 p=modelViewMatrix*vec4(position,1.0);vFade=smoothstep(5.,18.,length(p.xyz));gl_PointSize=2.8*uDpr;gl_Position=projectionMatrix*p;}`;
const fragment = `uniform vec3 uColor; varying float vFade;
void main(){float edge=1.-smoothstep(.15,1.,length(gl_PointCoord*2.-1.));if(edge<.01)discard;gl_FragColor=vec4(uColor,edge*.8*vFade);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
function Population({
  group,
  visible,
  clock,
}: {
  group: PopulationGroup;
  visible: boolean;
  clock: MutableRefObject<number>;
}) {
  const width = useThree((s) => s.size.width),
    gl = useThree((s) => s.gl);
  const geometry = useRef<BufferGeometry>(null);
  const last = useRef(Number.NaN);
  const positions = useMemo(() => {
    const buffer = new Float32Array(populationSamples.find((s) => s.id === group)!.records.length * 3);
    updatePopulationPositions(group, 0, buffer);
    return buffer;
  }, [group]);
  const uniforms = useMemo(
    () => ({ uDpr: { value: 1 }, uColor: { value: new Color(POPULATION_COLORS[group]) } }),
    [group],
  );
  useLayoutEffect(() => {
    geometry.current?.setDrawRange(0, Math.min(positions.length / 3, width < 768 ? 64 : 128));
  }, [width, positions]);
  useFrame(() => {
    uniforms.uDpr.value = gl.getPixelRatio();
    if (!visible || Math.abs(clock.current - last.current) < 0.01) return;
    updatePopulationPositions(group, clock.current, positions);
    const attribute = geometry.current?.getAttribute('position') as BufferAttribute | undefined;
    if (attribute) attribute.needsUpdate = true;
    last.current = clock.current;
  });
  return (
    <points
      visible={visible}
      frustumCulled={false}
      raycast={() => undefined}
      userData={{ populationGroup: group }}
    >
      <bufferGeometry ref={geometry}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={fragment}
        transparent
        depthWrite={false}
      />
    </points>
  );
}
export function SmallBodyPopulations({
  visible,
  clock,
}: {
  visible: Record<PopulationGroup, boolean>;
  clock: MutableRefObject<number>;
}) {
  return (
    <group>
      {POPULATION_GROUPS.map((group) => (
        <Population key={group} group={group} visible={visible[group]} clock={clock} />
      ))}
    </group>
  );
}
