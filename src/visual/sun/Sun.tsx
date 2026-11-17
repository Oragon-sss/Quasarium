import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, type Group } from 'three';
import { sphereVertex } from '@visual/shaders/noise';
import preset from './approved-preset.json';
import type { SurfaceQuality } from '@core/assets/AssetManager';
import { SolarActivity } from './SolarActivity';
import { photosphereFragment, SOLAR_LIMB_EXPONENTS, SOLAR_MODEL } from './photosphere';

/** Granule frequency relative to the preset: readable, still finer than the old tiles. */
const GRANULE_FREQUENCY = 0.85;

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
      // Fine texture, bright points and the facular network; off on weak devices.
      uDetail: { value: 1 },
      // Measured power-law limb darkening replaces the preset's linear 0.5.
      uLimbAlpha: { value: new Vector3(...SOLAR_LIMB_EXPONENTS) },
    }),
    [],
  );
  useLayoutEffect(() => {
    // Model granules stay deliberately larger than physical full-disc granules.
    uniforms.uScale.value =
      (low ? preset.mobile.granulationScale : preset.granulationScale) * GRANULE_FREQUENCY;
    uniforms.uDetail.value = low ? 0 : 1;
  }, [low, uniforms]);
  useFrame((_, delta) => {
    if (!reducedMotion && sphere.current)
      sphere.current.rotation.y += delta * preset.rotationRadiansPerSecond;
    if (!reducedMotion) uniforms.uTime.value += delta * 0.015;
  });
  return (
    <group ref={sphere}>
      <mesh userData={{ surfaceBodyId: 'sun', surfaceModel: SOLAR_MODEL }}>
        <sphereGeometry args={[radius, low ? 48 : 96, low ? 32 : 64]} />
        <shaderMaterial
          vertexShader={sphereVertex}
          fragmentShader={photosphereFragment}
          uniforms={uniforms}
          toneMapped={false}
        />
      </mesh>
      <SolarActivity radius={radius} low={low} time={uniforms} />
    </group>
  );
}
