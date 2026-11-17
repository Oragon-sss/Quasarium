import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { useEngineStore } from '@core/engine/engineStore';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { projectedDiameterPx } from '@core/camera/framing';
import { layoutLabels, type LabelAnchor } from '@core/camera/labelLayout';
import { PROTOTYPE_IDS } from '@core/scale/CoordinateMapper';
import { groupById, groupIdOf, isNotableMoon } from '@core/engine/bodyCategories';
import type { CelestialBody } from '@data/schema/celestialBody';
import { sceneBodies } from './sceneBodies';

interface Entry {
  body: CelestialBody;
  rank: number;
  label: HTMLSpanElement;
  line: SVGLineElement;
  width: number;
  height: number;
  shown: boolean;
  slot: number;
  transform: string;
}

/** Lower is more important; it decides who keeps a contested spot. */
function rankOf(body: CelestialBody): number {
  if (body.kind === 'star') return 1;
  if (body.kind === 'planet') return 2;
  if (body.kind === 'dwarf_planet') return 3;
  if (isNotableMoon(body)) return 4;
  if (body.kind === 'small_body') return 5;
  return 6;
}

const MIN_LABEL_SPACING = 8;

/**
 * One decorative screen-space layer; native canvas input passes through it.
 *
 * Stability rules (labels used to blink as bodies drifted):
 *   - only planets, dwarf planets, small bodies and well-known moons of the
 *     open system are labelled; any other moon only while hovered;
 *   - labels shown last frame are placed first and try their previous slot;
 *   - DOM is written only when a label's state actually changes.
 */
export function SceneLabels() {
  const { gl } = useThree();
  const entries = useRef(new Map<string, Entry>());
  const caption = useRef<HTMLDivElement | null>(null);
  const captionState = useRef({ text: '', transform: '', shown: false });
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
      const body = objectRegistry.require(id).body;
      const label = document.createElement('span');
      label.className = 'scene-body-label';
      label.dataset.bodyLabel = id;
      label.textContent = body.names.ru;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      layer.append(label);
      svg.append(line);
      entries.current.set(id, {
        body,
        rank: rankOf(body),
        label,
        line,
        width: 64,
        height: 32,
        shown: false,
        slot: 0,
        transform: '',
      });
      observer.observe(label);
    }
    const groupCaption = document.createElement('div');
    groupCaption.className = 'scene-group-caption';
    layer.append(groupCaption);
    caption.current = groupCaption;
    gl.domElement.parentElement?.append(layer);
    const current = entries.current;
    return () => {
      observer.disconnect();
      current.clear();
      caption.current = null;
      layer.remove();
    };
  }, [gl]);

  // Runs after CameraRig/BodyMarkers: projection uses this frame's actual camera/world.
  useFrame(({ camera, size }) => {
    const state = useEngineStore.getState();
    const focused = state.focusedId ? objectRegistry.get(state.focusedId)?.body : undefined;
    const openSystem = focused?.kind === 'moon' ? focused.parentId : focused?.id;
    const anchors: LabelAnchor[] = [];
    const ranks = new Map<string, number>();
    for (const [id, entry] of entries.current) {
      const object = sceneBodies.get(id);
      if (!object) continue;
      const { body } = entry;
      const hovered = id === state.hoveredId;
      if (body.kind === 'moon' && !hovered) {
        if (body.parentId !== openSystem || entry.rank > 4) continue;
        if (object.userData.distantPoint) continue;
      }
      object.getWorldPosition(point.current);
      const distance = camera.position.distanceTo(point.current);
      point.current.project(camera);
      const p = point.current;
      if (p.z < -1 || p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) continue;
      anchors.push({
        id,
        x: ((p.x + 1) * size.width) / 2,
        y: ((1 - p.y) * size.height) / 2,
        radius:
          projectedDiameterPx(object.userData.sceneRadius as number, distance, state.fovDeg, size.height) / 2,
        width: entry.width,
        height: entry.height,
      });
      ranks.set(id, hovered ? 0 : entry.shown ? entry.rank - 0.5 : entry.rank + 10);
    }
    // Hovered first, then whatever was already on screen, then by importance.
    anchors.sort((a, b) => ranks.get(a.id)! - ranks.get(b.id)! || a.id.localeCompare(b.id));
    const safe = {
      x: state.insets.left + 12,
      y: state.insets.top + 12,
      width: Math.max(0, size.width - state.insets.left - state.insets.right - 24),
      height: Math.max(0, size.height - state.insets.top - state.insets.bottom - 24),
    };
    const preferred = new Map<string, number>();
    for (const [id, entry] of entries.current) if (entry.shown) preferred.set(id, entry.slot);
    const placed = new Map(layoutLabels(anchors, safe, state.focusedId, preferred).map((p) => [p.id, p]));
    for (const [id, entry] of entries.current) {
      const rect = placed.get(id);
      if (!rect) {
        if (entry.shown) {
          entry.shown = false;
          entry.label.classList.remove('is-shown');
          entry.line.style.visibility = 'hidden';
        }
        continue;
      }
      if (!entry.shown) {
        entry.shown = true;
        entry.label.classList.add('is-shown');
        entry.line.style.visibility = 'visible';
      }
      entry.slot = rect.slot;
      const transform = `translate3d(${Math.round(rect.x)}px, ${Math.round(rect.y)}px, 0)`;
      if (transform !== entry.transform) {
        entry.transform = transform;
        entry.label.style.transform = transform;
      }
      const cx = rect.x + rect.width / 2,
        cy = rect.y + rect.height / 2;
      const dx = cx - rect.anchor.x,
        dy = cy - rect.anchor.y,
        length = Math.max(1, Math.hypot(dx, dy));
      entry.line.setAttribute('x1', (rect.anchor.x + (dx / length) * rect.anchor.radius).toFixed(1));
      entry.line.setAttribute('y1', (rect.anchor.y + (dy / length) * rect.anchor.radius).toFixed(1));
      entry.line.setAttribute('x2', cx.toFixed(1));
      entry.line.setAttribute('y2', cy.toFixed(1));
    }
    updateCaption(state.hoveredGroup, state.hoveredId, anchors, placed, safe);
  });

  function updateCaption(
    hoveredGroup: string | null,
    hoveredId: string | null,
    anchors: readonly LabelAnchor[],
    placed: ReadonlyMap<string, { x: number; y: number; width: number }>,
    safe: { x: number; y: number; width: number; height: number },
  ) {
    const element = caption.current;
    if (!element) return;
    const groupId = hoveredGroup ?? (hoveredId ? groupIdOf(hoveredId) : null);
    const group = groupId ? groupById(groupId) : null;
    let x = 0,
      y = 0,
      visible = false;
    if (group) {
      const hoveredRect = hoveredId ? placed.get(hoveredId) : undefined;
      const hoveredAnchor = hoveredId ? anchors.find((a) => a.id === hoveredId) : undefined;
      if (hoveredRect) {
        x = hoveredRect.x + hoveredRect.width / 2;
        y = hoveredRect.y - 4;
        visible = true;
      } else if (hoveredAnchor) {
        x = hoveredAnchor.x;
        y = hoveredAnchor.y - hoveredAnchor.radius - MIN_LABEL_SPACING;
        visible = true;
      } else {
        // Pointed at from the side panel: caption over the visible members.
        const members = new Set(group.members);
        if (groupId?.startsWith('moons:')) members.add(groupId.slice('moons:'.length));
        const inView = anchors.filter((a) => members.has(a.id));
        if (inView.length) {
          x = inView.reduce((sum, a) => sum + a.x, 0) / inView.length;
          y = Math.min(...inView.map((a) => a.y - a.radius)) - 28;
          visible = true;
        }
      }
    }
    const text = group ? `${group.title} · ${group.hint}` : '';
    const transform = `translate3d(${Math.round(Math.max(safe.x, Math.min(x, safe.x + safe.width)))}px, ${Math.round(Math.max(safe.y + 24, y))}px, 0) translate(-50%, -100%)`;
    const s = captionState.current;
    if (text !== s.text) {
      s.text = text;
      element.textContent = text;
    }
    if (visible && transform !== s.transform) {
      s.transform = transform;
      element.style.transform = transform;
    }
    if (visible !== s.shown) {
      s.shown = visible;
      element.classList.toggle('is-shown', visible);
    }
  }
  return null;
}
