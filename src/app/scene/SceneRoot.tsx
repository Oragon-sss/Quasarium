import { CameraRig } from '@app/scene/CameraRig';
import { BodyMarkers } from '@app/scene/BodyMarkers';
import { CosmicEnvironment } from '@visual/environment/CosmicEnvironment';
import { OrbitPaths } from '@visual/orbits/OrbitPaths';
import { SceneDiagnostics } from '@visual/SceneDiagnostics';

/**
 * Everything inside the Canvas.
 *
 * Visual materials stay separate from scientific positions and camera state.
 */
export function SceneRoot({
  reducedMotion,
  surfaceRotation,
  inspectionLight,
}: {
  reducedMotion: boolean;
  surfaceRotation: number;
  inspectionLight: boolean;
}) {
  return (
    <>
      <CameraRig reducedMotion={reducedMotion} />
      <CosmicEnvironment />
      <OrbitPaths />
      <SceneDiagnostics />
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 0, 0]} intensity={2.4} distance={0} decay={0} color="#ffb45a" />
      <BodyMarkers
        reducedMotion={reducedMotion}
        surfaceRotation={surfaceRotation}
        inspectionLight={inspectionLight}
      />
    </>
  );
}
