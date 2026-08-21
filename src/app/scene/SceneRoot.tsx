import { CameraRig } from '@app/scene/CameraRig';
import { BodyMarkers } from '@app/scene/BodyMarkers';

/**
 * Everything inside the Canvas.
 *
 * SCAFFOLDING alongside BodyMarkers: replaced by Kimi's production scene in
 * phase 6. The lighting here is a placeholder, not an art decision.
 */
export function SceneRoot({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <>
      <CameraRig reducedMotion={reducedMotion} />
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 0, 0]} intensity={2.4} distance={0} decay={0} color="#ffb45a" />
      <BodyMarkers />
    </>
  );
}
