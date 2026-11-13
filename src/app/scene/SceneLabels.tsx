import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { useEngineStore } from '@core/engine/engineStore';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { projectedDiameterPx } from '@core/camera/framing';
import { layoutLabels, type LabelAnchor } from '@core/camera/labelLayout';
import { PROTOTYPE_IDS } from '@core/scale/CoordinateMapper';

type Entry = { label: HTMLSpanElement; line: SVGLineElement; width: number; height: number };

/** One decorative screen-space layer; native canvas input passes through it. */
export function SceneLabels() {
  const { gl } = useThree();
  const entries = useRef(new Map<string, Entry>());
  const point = useRef(new Vector3());
  useEffect(() => {
    const layer = document.createElement('div');
    layer.className = 'scene-label-layer';
    layer.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    layer.append(svg);
    const observer = new ResizeObserver(() => {
      for (const entry of entries.current.values()) {
        entry.width = entry.label.offsetWidth;
        entry.height = entry.label.offsetHeight;
      }
    });
    for (const id of PROTOTYPE_IDS) {
      const label = document.createElement('span');
      label.className = 'scene-body-label';
      label.dataset.bodyLabel = id;
      label.textContent = objectRegistry.require(id).body.names.ru;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      layer.append(label);
      svg.append(line);
      entries.current.set(id, { label, line, width: 64, height: 32 });
      observer.observe(label);
    }
    gl.domElement.parentElement?.append(layer);
    const current = entries.current;
    return () => {
      observer.disconnect();
      current.clear();
      layer.remove();
    };
  }, [gl]);

  // Runs after CameraRig/BodyMarkers: projection uses this frame's actual camera/world.
  useFrame(({ camera, scene, size }) => {
    const state = useEngineStore.getState();
    const anchors: LabelAnchor[] = [];
    scene.traverse((object) => {
      const id = object.userData.atlasBodyId as string | undefined;
      if (!id) return;
      const entry = entries.current.get(id);
      if (!entry) return;
      const body = objectRegistry.require(id).body;
      const focused = state.focusedId ? objectRegistry.require(state.focusedId).body : null;
      const parent = focused?.kind === 'moon' ? focused.parentId : focused?.id;
      if (body.kind === 'moon' && body.parentId !== parent && id !== state.hoveredId) return;
      if (
        ['jupiter', 'saturn'].includes(body.parentId ?? '') &&
        object.userData.distantPoint &&
        id !== state.hoveredId
      )
        return;
      object.getWorldPosition(point.current);
      const distance = camera.position.distanceTo(point.current);
      point.current.project(camera);
      const p = point.current;
      if (p.z < -1 || p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return;
      anchors.push({
        id,
        x: ((p.x + 1) * size.width) / 2,
        y: ((1 - p.y) * size.height) / 2,
        radius:
          projectedDiameterPx(object.userData.sceneRadius as number, distance, state.fovDeg, size.height) / 2,
        width: entry.width,
        height: entry.height,
      });
    });
    anchors.sort(
      (a, b) =>
        Number(b.id === state.hoveredId) - Number(a.id === state.hoveredId) || a.id.localeCompare(b.id),
    );
    const safe = {
      x: state.insets.left + 12,
      y: state.insets.top + 12,
      width: Math.max(0, size.width - state.insets.left - state.insets.right - 24),
      height: Math.max(0, size.height - state.insets.top - state.insets.bottom - 24),
    };
    const placed = layoutLabels(anchors, safe, state.focusedId);
    for (const [id, entry] of entries.current) {
      const rect = placed.find((p) => p.id === id);
      entry.label.style.visibility = rect ? 'visible' : 'hidden';
      entry.line.style.visibility = rect ? 'visible' : 'hidden';
      if (!rect) continue;
      entry.label.style.transform = `translate3d(${rect.x}px, ${rect.y}px, 0)`;
      const cx = rect.x + rect.width / 2,
        cy = rect.y + rect.height / 2;
      const dx = cx - rect.anchor.x,
        dy = cy - rect.anchor.y,
        length = Math.hypot(dx, dy);
      entry.line.setAttribute('x1', String(rect.anchor.x + (dx / length) * rect.anchor.radius));
      entry.line.setAttribute('y1', String(rect.anchor.y + (dy / length) * rect.anchor.radius));
      entry.line.setAttribute('x2', String(cx));
      entry.line.setAttribute('y2', String(cy));
    }
  });
  return null;
}
