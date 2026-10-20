import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Group } from 'three';
import { sphereVertex } from '@visual/shaders/noise';
import preset from './approved-preset.json';
import type { SurfaceQuality } from '@core/assets/AssetManager';
import { SolarActivity } from './SolarActivity';
import { photosphereFragment, SOLAR_MODEL } from './photosphere';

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
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScale: { value: preset.granulationScale },
      uActivity: { value: preset.activityStrength },
      uLimb: { value: preset.limbDarkening },
    }),
    [],
  );
  useLayoutEffect(() => {
    // Readable model granules, deliberately larger than physical full-disc granules.
    uniforms.uScale.value = (low ? preset.mobile.granulationScale : preset.granulationScale) * 0.65;
  }, [low, uniforms]);
  useFrame((_, delta) => {
    if (!reducedMotion && sphere.current)
      sphere.current.rotation.y += delta * preset.rotationRadiansPerSecond;
    if (!reducedMotion) uniforms.uTime.value += delta * 0.015;
  });
  return (
    <group ref={sphere}>
      <mesh userData={{ surfaceBodyId: 'sun', surfaceModel: SOLAR_MODEL }}>
        <sphereGeometry args={[radius, low ? 40 : 64, low ? 28 : 48]} />
        <shaderMaterial
          vertexShader={sphereVertex}
          fragmentShader={photosphereFragment}
          uniforms={uniforms}
        />
      </mesh>
      <SolarActivity radius={radius} low={low} time={uniforms} />
    </group>
  );
}
