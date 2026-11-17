import { CameraRig } from '@app/scene/CameraRig';
import { BodyMarkers } from '@app/scene/BodyMarkers';
import { CosmicEnvironment } from '@visual/environment/CosmicEnvironment';
import { OrbitPaths } from '@visual/orbits/OrbitPaths';
import { SceneDiagnostics } from '@visual/SceneDiagnostics';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useEngineStore } from '@core/engine/engineStore';
import { PrototypeOrbits } from './PrototypeOrbits';
import { SceneLabels } from './SceneLabels';
import { MainBelt } from '@visual/environment/MainBelt';
import { SmallBodyPopulations } from '@visual/environment/SmallBodyPopulations';
import { OuterRegions } from '@visual/environment/OuterRegions';
import type { PopulationGroup } from '@core/scale/smallBodyPopulations';

/**
 * Everything inside the Canvas.
 *
 * Visual materials stay separate from scientific positions and camera state.
 */
export function SceneRoot({
  reducedMotion,
  surfaceRotation,
  inspectionLight,
  showBelt = true,
  showRings = true,
  regions = { kuiper: true, heliosphere: true, oort: true },
  populations,
}: {
  reducedMotion: boolean;
  surfaceRotation: number;
  inspectionLight: boolean;
  showBelt?: boolean;
  showRings?: boolean;
  regions?: { kuiper: boolean; heliosphere: boolean; oort: boolean };
  populations: Record<PopulationGroup, boolean>;
}) {
  const clock = useRef(0);
  const continuous = useEngineStore((s) => s.continuous);
  useFrame((_, delta) => {
    if (continuous && !reducedMotion && !useEngineStore.getState().paused) clock.current += delta * 0.05;
  });
  return (
    <>
      <CameraRig reducedMotion={reducedMotion} clock={clock} />
      <CosmicEnvironment />
      {continuous ? <PrototypeOrbits clock={clock} /> : <OrbitPaths />}
      {continuous && <MainBelt visible={showBelt} clock={clock} />}
      {continuous && <SmallBodyPopulations visible={populations} clock={clock} />}
      {continuous && (
        <OuterRegions
          kuiper={regions.kuiper}
          heliosphere={regions.heliosphere}
          oort={regions.oort}
          clock={clock}
        />
      )}
      <SceneDiagnostics />
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 0, 0]} intensity={2.4} distance={0} decay={0} color="#ffb45a" />
      <BodyMarkers
        reducedMotion={reducedMotion}
        surfaceRotation={surfaceRotation}
        inspectionLight={inspectionLight}
        clock={clock}
        ringsVisible={showRings}
      />
      {continuous && <SceneLabels />}
    </>
  );
}
