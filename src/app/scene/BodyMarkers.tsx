import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import { engine, useEngineStore } from '@core/engine/engineStore';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { projectedDiameterPx } from '@core/camera/framing';
import type { CelestialBody } from '@data/schema/celestialBody';

/**
 * Placeholder bodies — grey spheres on real orbits.
 *
 * SCAFFOLDING. This file belongs to the engine only until Kimi delivers the
 * production scene in `src/visual/**` (phase 6), at which point it is deleted.
 * It exists to prove the engine works end to end without borrowing Kimi's
 * ownership of how anything looks.
 *
 * Two things here are not placeholders and must survive into the real scene:
 *   - positions come from the Kepler solver and the CoordinateMapper, never
 *     from hand-placed coordinates;
 *   - the click target is a separate invisible sphere sized in CSS pixels, so
 *     a five-pixel moon is still reachable (docs/07-performance.md).
 */

/** WCAG 2.2 minimum pointer target. A body smaller than this gets an invisible collar. */
const MIN_HIT_TARGET_PX = 24;

/** Simulated days per real second. Slow enough to read as motion, not as spinning. */
const DAYS_PER_SECOND = 2;

interface Marker {
  body: CelestialBody;
  sceneRadius: number;
  isFocusOrigin: boolean;
}

export function BodyMarkers() {
  const level = useEngineStore((state) => state.scale.level);
  const focusedId = useEngineStore((state) => state.focusedId);
  const hoveredId = useEngineStore((state) => state.hoveredId);
  const viewportHeight = useEngineStore((state) => state.viewport.height);
  const fovDeg = useEngineStore((state) => state.fovDeg);
  const cameraDistance = useEngineStore((state) => state.camera.distance);

  const markers = useMemo<Marker[]>(() => {
    const visible = objectRegistry.visibleAt(level, focusedId);

    return visible.map((body) => ({
      body,
      sceneRadius: coordinateMapper.toSceneRadius(body.physical.radiusKm ?? 1, level),
      // Whatever the level is centred on sits at the origin; everything else
      // orbits around it.
      isFocusOrigin:
        (level === 'SOLAR_SYSTEM' && body.parentId === null) ||
        (level !== 'SOLAR_SYSTEM' && body.id === focusedId),
    }));
  }, [level, focusedId]);

  const groups = useRef(new Map<string, Group>());
  const elapsedDays = useRef(0);

  useFrame((_, delta) => {
    elapsedDays.current += delta * DAYS_PER_SECOND;

    // Positions are written straight onto the Three.js objects. No React state
    // is touched here, which is the rule that keeps the frame loop cheap.
    for (const marker of markers) {
      const group = groups.current.get(marker.body.id);
      if (!group) continue;

      if (marker.isFocusOrigin) {
        group.position.set(0, 0, 0);
        continue;
      }

      const { position } = objectRegistry.positionOf(marker.body.id, elapsedDays.current);
      const scene = coordinateMapper.toScene(position, level);
      group.position.set(scene.x, scene.z, scene.y);
    }
  });

  return (
    <group>
      {markers.map((marker) => (
        <BodyMarker
          key={marker.body.id}
          marker={marker}
          isHovered={hoveredId === marker.body.id}
          hitRadius={hitRadiusFor(marker.sceneRadius, cameraDistance, fovDeg, viewportHeight)}
          onRegister={(group) => {
            if (group) groups.current.set(marker.body.id, group);
            else groups.current.delete(marker.body.id);
          }}
          onSelect={() => {
            void selectBody(marker.body);
          }}
        />
      ))}
    </group>
  );
}

/** Scene radius that projects to at least the minimum pointer target. */
function hitRadiusFor(
  sceneRadius: number,
  cameraDistance: number,
  fovDeg: number,
  viewportHeight: number,
): number {
  const diameterPx = projectedDiameterPx(sceneRadius, cameraDistance, fovDeg, viewportHeight);
  if (!Number.isFinite(diameterPx) || diameterPx >= MIN_HIT_TARGET_PX) return sceneRadius;

  return sceneRadius * (MIN_HIT_TARGET_PX / Math.max(diameterPx, 0.01));
}

/** Clicking a planet enters its system; clicking a moon opens it. */
async function selectBody(body: CelestialBody): Promise<void> {
  if (body.kind === 'planet') {
    const level = useEngineStore.getState().scale.level;
    if (level === 'SOLAR_SYSTEM') {
      await engine.enterPlanetSystem(body.id);
      return;
    }
  }

  if (body.kind === 'moon') {
    await engine.enterBodyDetail(body.id);
    return;
  }

  await engine.focusObject(body.id);
}

interface BodyMarkerProps {
  marker: Marker;
  isHovered: boolean;
  hitRadius: number;
  onRegister: (group: Group | null) => void;
  onSelect: () => void;
}

function BodyMarker({ marker, isHovered, hitRadius, onRegister, onSelect }: BodyMarkerProps) {
  const meshRef = useRef<Mesh>(null);
  const { body, sceneRadius } = marker;

  // Placeholder colouring: warm for the star, cool for everything else. The
  // real materials are Kimi's, and nothing here should outlive phase 6.
  const colour = body.kind === 'star' ? '#ff8a2b' : body.kind === 'planet' ? '#8b7bb8' : '#6f6a86';

  return (
    <group ref={onRegister}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[sceneRadius, 32, 24]} />
        <meshStandardMaterial
          color={colour}
          // Placeholders carry their own faint glow so a three-pixel Neptune is
          // still findable against a near-black background. Real materials are
          // Kimi's; this only has to be verifiable.
          emissive={colour}
          emissiveIntensity={body.kind === 'star' ? 1.6 : 0.45}
          roughness={0.75}
        />
      </mesh>

      {/* Invisible collar so a body only a few pixels wide is still clickable. */}
      <mesh
        visible={false}
        onPointerOver={(event) => {
          event.stopPropagation();
          useEngineStore.getState().setHovered(body.id);
        }}
        onPointerOut={() => useEngineStore.getState().setHovered(null)}
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
      >
        <sphereGeometry args={[Math.max(hitRadius, sceneRadius), 12, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {isHovered && (
        <mesh>
          <ringGeometry args={[sceneRadius * 1.4, sceneRadius * 1.55, 48]} />
          <meshBasicMaterial color="#ffb45a" transparent opacity={0.8} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
