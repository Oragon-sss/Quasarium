import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { BufferGeometry, PerspectiveCamera } from 'three';
import { createKuiperBelt, KUIPER_MAX_POINTS, KUIPER_MOBILE_POINTS } from '@core/scale/outerRegions';
import earth from '@data/bodies/earth.json';
import { beltFragment, beltUniforms, beltVertex, pxPerUnit } from './beltPoints';

/** Icy Kuiper Belt particles: same sunlit-rock look as the main belt, bluer and larger. */
export function KuiperBelt({ visible, clock }: { visible: boolean; clock: MutableRefObject<number> }) {
  const geometry = useRef<BufferGeometry>(null);
  const width = useThree((s) => s.size.width);
  const gl = useThree((s) => s.gl);
  const sample = useMemo(() => createKuiperBelt(), []);
  const uniforms = useMemo(() => beltUniforms('#b9c8e6', earth.orbit.orbitalPeriodDays, 0.55), []);
  useLayoutEffect(() => {
    geometry.current?.setDrawRange(0, width < 768 ? KUIPER_MOBILE_POINTS : KUIPER_MAX_POINTS);
  }, [width]);
  useFrame(({ camera, size }) => {
    uniforms.uTime.value = clock.current;
    uniforms.uDpr.value = gl.getPixelRatio();
    uniforms.uPxPerUnit.value = pxPerUnit(size.height, (camera as PerspectiveCamera).fov ?? 45);
  });
  return (
    <points visible={visible} frustumCulled={false} raycast={() => undefined} userData={{ region: 'kuiper' }}>
      <bufferGeometry ref={geometry}>
        <bufferAttribute attach="attributes-position" args={[sample.positions, 3]} />
        <bufferAttribute attach="attributes-aOrbit" args={[sample.axes, 1]} />
        <bufferAttribute attach="attributes-aSize" args={[sample.sizes, 1]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={beltVertex}
        fragmentShader={beltFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}
