import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Vector3, type Group } from 'three';
import { PlanetRings } from '@visual/bodies/PlanetRings';
import { Sun } from '@visual/sun/Sun';
import { PlanetMaterial } from '@visual/bodies/PlanetMaterial';
import { engine, useEngineStore } from '@core/engine/engineStore';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { projectedDiameterPx } from '@core/camera/framing';
import type { CelestialBody } from '@data/schema/celestialBody';
import { surfaceQuality } from '@core/assets/AssetManager';

/**
 * Scientific scene composition with procedural visual materials.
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

export function BodyMarkers({
  reducedMotion,
  surfaceRotation,
  inspectionLight,
}: {
  reducedMotion: boolean;
  surfaceRotation: number;
  inspectionLight: boolean;
}) {
  const level = useEngineStore((state) => state.scale.level);
  const focusedId = useEngineStore((state) => state.focusedId);
  const hoveredId = useEngineStore((state) => state.hoveredId);
  const viewportHeight = useEngineStore((state) => state.viewport.height);
  const fovDeg = useEngineStore((state) => state.fovDeg);
  const cameraDistance = useEngineStore((state) => state.camera.distance * state.view.zoom);

  const markers = useMemo<Marker[]>(() => {
    const visible =
      level === 'SOLAR_SYSTEM' && focusedId === objectRegistry.root.id
        ? [objectRegistry.root]
        : objectRegistry.visibleAt(level, focusedId);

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
    if (!reducedMotion) elapsedDays.current += delta * DAYS_PER_SECOND;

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
          key={`${level}:${marker.body.id}`}
          marker={marker}
          elapsedDays={elapsedDays}
          reducedMotion={reducedMotion}
          surfaceRotation={level === 'BODY_DETAIL' ? surfaceRotation : 0}
          inspectionLight={level === 'BODY_DETAIL' && inspectionLight}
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
    if (level === 'PLANET_SYSTEM') {
      await engine.enterBodyDetail(body.id);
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
  elapsedDays: MutableRefObject<number>;
  inspectionLight: boolean;
  surfaceRotation: number;
  reducedMotion: boolean;
  marker: Marker;
  isHovered: boolean;
  hitRadius: number;
  onRegister: (group: Group | null) => void;
  onSelect: () => void;
}

function BodyMarker({
  elapsedDays,
  marker,
  isHovered,
  hitRadius,
  onRegister,
  onSelect,
  reducedMotion,
  surfaceRotation,
  inspectionLight,
}: BodyMarkerProps) {
  const groupRef = useRef<Group | null>(null);
  const { body, sceneRadius } = marker;
  const sunDirection = useMemo(() => new Vector3(-1, 0.3, 1), []);
  const level = useEngineStore((state) => state.scale.level);
  const viewport = useEngineStore((state) => state.viewport);
  const cameraDistance = useEngineStore((state) => state.camera.distance * state.view.zoom);
  const fov = useEngineStore((state) => state.fovDeg);
  const previousQuality = useRef<ReturnType<typeof surfaceQuality>>('low');
  const quality = surfaceQuality(
    projectedDiameterPx(sceneRadius, cameraDistance, fov, viewport.height),
    viewport.width < 768,
    previousQuality.current,
  );
  previousQuality.current = quality;
  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    if (level === 'SOLAR_SYSTEM') sunDirection.copy(group.position).negate().normalize();
    else {
      const planetId = body.kind === 'planet' ? body.id : body.parentId;
      if (!planetId) return;
      const p = objectRegistry.positionOf(planetId, elapsedDays.current).position;
      sunDirection.set(-p.x, -p.z, -p.y).normalize();
    }
  });

  return (
    <group
      userData={{ atlasBodyId: body.id }}
      ref={(group) => {
        groupRef.current = group;
        onRegister(group);
      }}
    >
      {body.kind === 'star' ? (
        <Sun radius={sceneRadius} reducedMotion={reducedMotion} />
      ) : (
        <mesh>
          <sphereGeometry
            args={[
              sceneRadius,
              level === 'BODY_DETAIL' ? (viewport.width < 768 ? 40 : 64) : 32,
              level === 'BODY_DETAIL' ? (viewport.width < 768 ? 28 : 48) : 24,
            ]}
          />
          <PlanetMaterial
            id={body.id}
            sunDirection={sunDirection}
            quality={quality}
            rotation={surfaceRotation}
            inspectionLight={inspectionLight}
          />
        </mesh>
      )}
      {(body.id === 'saturn' || body.id === 'uranus') && (
        <PlanetRings
          id={body.id}
          radius={sceneRadius}
          sunDirection={sunDirection}
          inspectionLight={inspectionLight}
        />
      )}
      <Html position={[0, sceneRadius * 1.6, 0]} center style={{ pointerEvents: 'none' }}>
        <span className="scene-body-label" aria-hidden="true">
          {body.names.ru}
        </span>
      </Html>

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
