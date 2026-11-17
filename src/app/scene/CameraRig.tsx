import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from 'three';
import { useEngineStore } from '@core/engine/engineStore';
import { useCameraGestures } from './useCameraGestures';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { sceneFarPlane } from '@core/camera/framing';
import { kuiperExtent } from '@core/scale/outerRegions';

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

export function CameraRig({
  reducedMotion,
  clock,
}: {
  reducedMotion: boolean;
  clock: MutableRefObject<number>;
}) {
  useCameraGestures();
  const camera = useThree((state) => state.camera);
  const target = useEngineStore((state) => state.camera);
  const view = useEngineStore((state) => state.view);
  const isTransitioning = useEngineStore((state) => state.isTransitioning);
  const fovDeg = useEngineStore((state) => state.fovDeg);
  const viewport = useEngineStore((state) => state.viewport);
  const insets = useEngineStore((state) => state.insets);

  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = fovDeg;
      // Shift the frustum, not the orbit's pivot: panels must not make the
      // camera rotate around an empty point beside the inspected body.
      camera.setViewOffset(
        viewport.width,
        viewport.height,
        (insets.right - insets.left) / 2,
        (insets.bottom - insets.top) / 2,
        viewport.width,
        viewport.height,
      );
      camera.updateProjectionMatrix();
    }
  }, [camera, fovDeg, viewport, insets]);

  // Where the camera currently is, kept out of React so the frame loop can
  // write to it without causing a render.
  const worldExtent = useMemo(() => Math.max(coordinateMapper.prototypeWorldExtent(), kuiperExtent()), []);
  const current = useRef({ radius: 0, azimuth: 0, polar: 0, lookX: 0, lookY: 0, lookZ: 0 });
  // While a body is focused the pivot is tracked in that body's moving frame:
  // only the offset from the body is damped, so an orbiting moon never outruns
  // the camera and, once arrived, stays exactly centred.
  const tracking = useRef<{ id: string; x: number; y: number; z: number } | null>(null);
  const initialised = useRef(false);

  const radius = target.distance * Math.hypot(1, 0.6) * view.zoom;
  const desired = {
    radius,
    azimuth: view.azimuth,
    polar: view.polar,
    lookX: target.lookAtX,
    lookY: target.lookAtY,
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
    const state = useEngineStore.getState();
    const now = current.current;
    // Frame-rate independent damping: the same easing at 30 and at 144 fps.
    const t = reducedMotion ? 1 : 1 - Math.exp(-DAMPING * delta);
    let tracked = false;
    if (state.continuous && state.focusedId) {
      const p = coordinateMapper.prototypePosition(state.focusedId, clock.current);
      desired.lookX = p.x;
      desired.lookY = p.y;
      desired.lookZ = p.z;
      if (tracking.current?.id !== state.focusedId)
        tracking.current = {
          id: state.focusedId,
          x: now.lookX - p.x,
          y: now.lookY - p.y,
          z: now.lookZ - p.z,
        };
      const offset = tracking.current;
      offset.x -= offset.x * t;
      offset.y -= offset.y * t;
      offset.z -= offset.z * t;
      now.lookX = p.x + offset.x;
      now.lookY = p.y + offset.y;
      now.lookZ = p.z + offset.z;
      tracked = true;
    } else tracking.current = null;

    // Spherical damping never cuts through the body on a large orbit gesture.
    const angleGap = Math.atan2(
      Math.sin(desired.azimuth - now.azimuth),
      Math.cos(desired.azimuth - now.azimuth),
    );
    now.azimuth += angleGap * t;
    now.polar += (desired.polar - now.polar) * t;
    now.radius += (desired.radius - now.radius) * t;
    if (!tracked) {
      now.lookX += (desired.lookX - now.lookX) * t;
      now.lookY += (desired.lookY - now.lookY) * t;
      now.lookZ += (desired.lookZ - now.lookZ) * t;
    }

    camera.position.set(
      now.lookX + now.radius * Math.sin(now.polar) * Math.sin(now.azimuth),
      now.lookY + now.radius * Math.cos(now.polar),
      now.lookZ + now.radius * Math.sin(now.polar) * Math.cos(now.azimuth),
    );
    camera.lookAt(now.lookX, now.lookY, now.lookZ);
    if (state.continuous && camera instanceof PerspectiveCamera) {
      const far = sceneFarPlane(camera.position.length(), worldExtent);
      if (Math.abs(camera.far - far) > 1) {
        camera.far = far;
        camera.updateProjectionMatrix();
      }
    }

    if (isTransitioning) {
      const gap =
        Math.abs(desired.radius - now.radius) +
        Math.abs(angleGap) * now.radius +
        Math.abs(desired.polar - now.polar) * now.radius +
        Math.hypot(desired.lookX - now.lookX, desired.lookY - now.lookY, desired.lookZ - now.lookZ);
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
