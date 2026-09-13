import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from 'three';
import { useEngineStore } from '@core/engine/engineStore';

/**
 * Moves the camera toward whatever target the engine has set.
 *
 * Damping rather than a scripted tween, on purpose: retargeting mid-flight is
 * simply a change of destination, so a second `enterPlanetSystem` while the
 * first is still running redirects the camera instead of queueing a second
 * animation. That idempotence is a requirement of the facade
 * (docs/04-architecture.md), and here it comes for free.
 */

/** Fraction of the remaining gap closed per second. Higher feels snappier. */
const DAMPING = 3.2;
/** Below this, the camera counts as arrived. Scene units. */
const SETTLE_EPSILON = 0.01;

export function CameraRig({ reducedMotion }: { reducedMotion: boolean }) {
  const camera = useThree((state) => state.camera);
  const target = useEngineStore((state) => state.camera);
  const isTransitioning = useEngineStore((state) => state.isTransitioning);
  const fovDeg = useEngineStore((state) => state.fovDeg);

  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = fovDeg;
      camera.updateProjectionMatrix();
    }
  }, [camera, fovDeg]);

  // Where the camera currently is, kept out of React so the frame loop can
  // write to it without causing a render.
  const current = useRef({ x: 0, y: 0, z: 0, lookX: 0, lookY: 0, lookZ: 0 });
  const initialised = useRef(false);

  const desired = {
    x: target.offsetX,
    // ~31° above the orbital plane. Lower than this and the system reads as a
    // line rather than a disc; higher and the sense of depth goes.
    y: target.distance * 0.6 + target.offsetY,
    z: target.distance,
    lookX: target.lookAtX + target.offsetX,
    lookY: target.lookAtY + target.offsetY,
    lookZ: target.lookAtZ,
  };

  // Tell the engine a renderer exists. Without this the store completes every
  // navigation instantly, which is right for the 2D fallback and wrong here.
  useEffect(() => {
    useEngineStore.getState().setRendererAttached(true);
    return () => useEngineStore.getState().setRendererAttached(false);
  }, []);

  // First frame, and any reduced-motion navigation, place the camera outright.
  useEffect(() => {
    if (initialised.current && !reducedMotion) return;
    current.current = { ...desired };
    initialised.current = true;
    // A jump has no journey to finish, so the transition ends immediately.
    useEngineStore.getState().reportTransitionComplete();
    // The camera target is the only meaningful dependency; spreading `desired`
    // here would re-run this effect every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, target]);

  useFrame((_, delta) => {
    const now = current.current;
    // Frame-rate independent damping: the same easing at 30 and at 144 fps.
    const t = 1 - Math.exp(-DAMPING * delta);

    now.x += (desired.x - now.x) * t;
    now.y += (desired.y - now.y) * t;
    now.z += (desired.z - now.z) * t;
    now.lookX += (desired.lookX - now.lookX) * t;
    now.lookY += (desired.lookY - now.lookY) * t;
    now.lookZ += (desired.lookZ - now.lookZ) * t;

    camera.position.set(now.x, now.y, now.z);
    camera.lookAt(now.lookX, now.lookY, now.lookZ);

    if (isTransitioning) {
      const gap = Math.hypot(desired.x - now.x, desired.y - now.y, desired.z - now.z);
      if (gap < SETTLE_EPSILON) {
        // Once per navigation, not once per frame: this ends the transition and
        // resolves the promise the facade handed out. It is not a per-frame
        // state write, which is the thing docs/07-performance.md forbids.
        useEngineStore.getState().reportTransitionComplete();
      }
    }
  });

  return null;
}
