import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { engine, useEngineStore } from '@core/engine/engineStore';
import { wheelPixels } from '@core/camera/gestures';

/** Canvas-only input. Panels, range inputs and browser Ctrl+wheel are untouched. */
export function useCameraGestures() {
  const { gl, camera, scene } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const pointers = new Map<number, { x: number; y: number; startX: number; startY: number }>();
    let dragged = false;
    let pinchDistance = 0;
    let blockUntil = 0;
    let wheelCandidate: string | null = null;
    let wheelOrigin: { x: number; y: number; direction: number } | null = null;
    const world = new Vector3();

    const pick = (x: number, y: number) => {
      const rect = canvas.getBoundingClientRect();
      let best = 96;
      let id: string | null = null;
      scene.traverse((object) => {
        const bodyId = object.userData.atlasBodyId as string | undefined;
        if (!bodyId) return;
        object.getWorldPosition(world).project(camera);
        if (world.z < -1 || world.z > 1) return;
        const px = rect.left + ((world.x + 1) * rect.width) / 2;
        const py = rect.top + ((1 - world.y) * rect.height) / 2;
        const distance = Math.hypot(x - px, y - py);
        if (distance < best) {
          best = distance;
          id = bodyId;
        }
      });
      return id;
    };
    const zoom = (pixels: number, id: string | null) => {
      const now = performance.now();
      if (now < blockUntil) return;
      const before = useEngineStore.getState();
      engine.zoomCamera(pixels, id);
      const after = useEngineStore.getState();
      if (!after.continuous && (after.scale !== before.scale || after.focusedId !== before.focusedId)) {
        blockUntil = now + 450;
        wheelCandidate = null;
        wheelOrigin = null;
      }
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      wheelOrigin = null;
      if (pointers.size === 0) dragged = false;
      pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
        startX: event.clientX,
        startY: event.clientY,
      });
      canvas.setPointerCapture(event.pointerId);
      if (pointers.size > 1) {
        dragged = true;
        const [a, b] = [...pointers.values()];
        pinchDistance = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      }
    };
    const move = (event: PointerEvent) => {
      const point = pointers.get(event.pointerId);
      if (!point) return;
      const dx = event.clientX - point.x;
      const dy = event.clientY - point.y;
      point.x = event.clientX;
      point.y = event.clientY;
      if (Math.hypot(point.x - point.startX, point.y - point.startY) > 5) dragged = true;
      if (!dragged) return;
      useEngineStore.getState().setHovered(null);
      if (pointers.size > 1) {
        const [a, b] = [...pointers.values()];
        const distance = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (pinchDistance > 0 && distance > 0) zoom(Math.log(pinchDistance / distance) / 0.0018, null);
        pinchDistance = distance;
      } else {
        const size = Math.max(1, canvas.clientHeight);
        engine.rotateCamera(dx / size, dy / size);
      }
    };
    const up = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      pinchDistance = 0;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    const click = (event: MouseEvent) => {
      // A drag over a planet is not a click that navigates away on release.
      if (dragged) {
        event.stopImmediatePropagation();
        event.preventDefault();
      }
    };
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || event.deltaY === 0) return;
      event.preventDefault();
      const direction = Math.sign(event.deltaY);
      // Zoom moves projected bodies under a stationary pointer. Keep the user's
      // original target even on slow frames; elapsed time must not select the Sun
      // instead. Reacquire only after pointer movement, reversal or navigation.
      if (
        !wheelOrigin ||
        direction !== wheelOrigin.direction ||
        Math.hypot(event.clientX - wheelOrigin.x, event.clientY - wheelOrigin.y) > 5
      ) {
        wheelCandidate = pick(event.clientX, event.clientY);
        wheelOrigin = { x: event.clientX, y: event.clientY, direction };
      }
      zoom(wheelPixels(event.deltaY, event.deltaMode, canvas.clientHeight), wheelCandidate);
    };
    const previousTouchAction = canvas.style.touchAction;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture', up);
    canvas.addEventListener('click', click, true);
    canvas.addEventListener('wheel', wheel, { passive: false });
    const unsubscribe = useEngineStore.subscribe((next, previous) => {
      if (
        (!next.continuous && (next.scale !== previous.scale || next.focusedId !== previous.focusedId)) ||
        (next.view.zoom === 1 && previous.view.zoom !== 1)
      )
        wheelOrigin = null;
    });
    return () => {
      unsubscribe();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('lostpointercapture', up);
      canvas.removeEventListener('click', click, true);
      canvas.removeEventListener('wheel', wheel);
      for (const id of pointers.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      pointers.clear();
      canvas.style.touchAction = previousTouchAction;
    };
  }, [gl, camera, scene]);
}
