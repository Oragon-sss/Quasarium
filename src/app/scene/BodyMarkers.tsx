import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { SphereGeometry, Vector3, Mesh, type Group } from 'three';
import { PlanetRings } from '@visual/bodies/PlanetRings';
import { hasRingModel } from '@core/scale/ringLayout';
import { Sun } from '@visual/sun/Sun';
import { PlanetMaterial } from '@visual/bodies/PlanetMaterial';
import { IllustratedAtmosphere } from '@visual/bodies/IllustratedAtmosphere';
import { EarthLayers } from '@visual/bodies/EarthLayers';
import { engine, useEngineStore } from '@core/engine/engineStore';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { coordinateMapper, PROTOTYPE_IDS, prototypeShape } from '@core/scale/CoordinateMapper';
import { hasActiveMap } from '@visual/bodies/surfaceStyles';
import { AtmosphereHalo } from '@visual/bodies/AtmosphereHalo';
import { projectedDiameterPx } from '@core/camera/framing';
import type { CelestialBody } from '@data/schema/celestialBody';
import { surfaceQuality } from '@core/assets/AssetManager';
import { detailedSatelliteIds } from '@core/scale/satelliteRepresentation';
import { DistantSatelliteMoons } from './DistantSatelliteMoons';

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
  clock,
  ringsVisible = true,
}: {
  reducedMotion: boolean;
  surfaceRotation: number;
  inspectionLight: boolean;
  clock: MutableRefObject<number>;
  ringsVisible?: boolean;
}) {
  const continuous = useEngineStore((s) => s.continuous);
  const level = useEngineStore((state) => state.scale.level);
  const focusedId = useEngineStore((state) => state.focusedId);
  const hoveredId = useEngineStore((state) => state.hoveredId);
  const viewportHeight = useEngineStore((state) => state.viewport.height);
  const fovDeg = useEngineStore((state) => state.fovDeg);
  const cameraDistance = useEngineStore((state) => state.camera.distance * state.view.zoom);
  // One owned set for the three large moon families, including pick collars.
  // Child meshes scale unit geometry; no per-moon allocation on selection/zoom.
  const satelliteGeometries = useMemo(
    () =>
      continuous
        ? [
            new SphereGeometry(1, 16, 12),
            new SphereGeometry(1, 24, 16),
            new SphereGeometry(1, 32, 24),
            new SphereGeometry(1, 12, 8),
          ]
        : null,
    [continuous],
  );
  useEffect(() => () => satelliteGeometries?.forEach((g) => g.dispose()), [satelliteGeometries]);

  const markers = useMemo<Marker[]>(() => {
    const visible = continuous
      ? PROTOTYPE_IDS.map((id) => objectRegistry.require(id).body)
      : level === 'SOLAR_SYSTEM' && focusedId === objectRegistry.root.id
        ? [objectRegistry.root]
        : objectRegistry.visibleAt(level, focusedId);

    return visible.map((body) => ({
      body,
      sceneRadius: continuous
        ? coordinateMapper.prototypeRadius(body.id)
        : coordinateMapper.toSceneRadius(body.physical.radiusKm ?? 1, level),
      // Whatever the level is centred on sits at the origin; everything else
      // orbits around it.
      isFocusOrigin:
        (level === 'SOLAR_SYSTEM' && body.parentId === null) ||
        (level !== 'SOLAR_SYSTEM' && body.id === focusedId),
    }));
  }, [level, focusedId, continuous]);

  const groups = useRef(new Map<string, Group>());
  const elapsedDays = useRef(0);
  const projected = useMemo(() => new Vector3(), []);

  useFrame(({ camera, size }, delta) => {
    if (!reducedMotion) elapsedDays.current += delta * DAYS_PER_SECOND;

    // Positions are written straight onto the Three.js objects. No React state
    // is touched here, which is the rule that keeps the frame loop cheap.
    for (const marker of markers) {
      const group = groups.current.get(marker.body.id);
      if (!group) continue;

      if (!continuous && marker.isFocusOrigin) {
        group.position.set(0, 0, 0);
        continue;
      }

      if (continuous) {
        const p = coordinateMapper.prototypePosition(marker.body.id, clock.current);
        group.position.set(p.x, p.y, p.z);
        continue;
      }
      const { position } = objectRegistry.positionOf(marker.body.id, elapsedDays.current);
      const scene = coordinateMapper.toScene(position, level);
      group.position.set(scene.x, scene.z, scene.y);
    }
    if (continuous)
      for (const family of ['jupiter', 'saturn']) {
        const candidates = markers
          .filter((m) => m.body.parentId === family)
          .map((m) => {
            const group = groups.current.get(m.body.id)!;
            projected.copy(group.position).project(camera);
            return {
              id: m.body.id,
              diameter: projectedDiameterPx(
                m.sceneRadius,
                camera.position.distanceTo(group.position),
                fovDeg,
                size.height,
              ),
              inView:
                projected.z >= -1 &&
                projected.z <= 1 &&
                Math.abs(projected.x) <= 1 &&
                Math.abs(projected.y) <= 1,
            };
          });
        const details = detailedSatelliteIds(candidates, useEngineStore.getState().focusedId);
        for (const c of candidates) groups.current.get(c.id)!.userData.distantPoint = !details.has(c.id);
      }
  });

  return (
    <group>
      {markers.map((marker) => (
        <BodyMarker
          key={continuous ? marker.body.id : `${level}:${marker.body.id}`}
          marker={marker}
          unitGeometries={
            marker.body.kind === 'moon' &&
            ['neptune', 'uranus', 'jupiter', 'saturn'].includes(marker.body.parentId ?? '')
              ? satelliteGeometries
              : null
          }
          elapsedDays={continuous ? clock : elapsedDays}
          reducedMotion={reducedMotion}
          surfaceRotation={level === 'BODY_DETAIL' ? surfaceRotation : 0}
          inspectionLight={level === 'BODY_DETAIL' && inspectionLight}
          continuous={continuous}
          ringsVisible={ringsVisible}
          isHovered={
            hoveredId === marker.body.id && !(marker.body.kind === 'star' && focusedId === marker.body.id)
          }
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
      {continuous && (
        <>
          <DistantSatelliteMoons groups={groups} parentId="jupiter" />
          <DistantSatelliteMoons groups={groups} parentId="saturn" />
        </>
      )}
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
  if (useEngineStore.getState().continuous) return engine.selectBody(body.id);
  if (body.kind === 'planet' || body.kind === 'dwarf_planet') {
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
  unitGeometries: SphereGeometry[] | null;
  continuous: boolean;
  ringsVisible: boolean;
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
  unitGeometries,
  elapsedDays,
  marker,
  isHovered,
  hitRadius,
  onRegister,
  onSelect,
  reducedMotion,
  surfaceRotation,
  inspectionLight,
  continuous,
  ringsVisible,
}: BodyMarkerProps) {
  const groupRef = useRef<Group | null>(null);
  const surfaceStyle = useEngineStore((s) => s.surfaceStyle);
  const hitRef = useRef<Mesh>(null);
  const surfaceRef = useRef<Mesh>(null);
  const haloRef = useRef<Mesh>(null);
  const { body, sceneRadius } = marker;
  const sunDirection = useMemo(() => new Vector3(-1, 0.3, 1), []);
  const level = useEngineStore((state) => state.scale.level);
  const viewport = useEngineStore((state) => state.viewport);
  const cameraDistance = useEngineStore((state) => state.camera.distance * state.view.zoom);
  const fov = useEngineStore((state) => state.fovDeg);
  const previousQuality = useRef<ReturnType<typeof surfaceQuality>>('low');
  const target = useEngineStore((s) => s.camera);
  const view = useEngineStore((s) => s.view);
  const geometries = useMemo(
    () =>
      unitGeometries ??
      (continuous && body.kind !== 'star'
        ? [
            new SphereGeometry(sceneRadius, 16, 12),
            new SphereGeometry(sceneRadius, 40, 28),
            new SphereGeometry(sceneRadius, 64, 48),
          ].map((geometry) => geometry.scale(...prototypeShape(body.id)))
        : []),
    [continuous, body.kind, body.id, sceneRadius, unitGeometries],
  );
  useEffect(
    () => () => {
      if (!unitGeometries) geometries.forEach((g) => g.dispose());
    },
    [geometries, unitGeometries],
  );
  let textureDistance = cameraDistance;
  if (continuous) {
    const focused = useEngineStore.getState().focusedId;
    const pivot = focused
      ? coordinateMapper.prototypePosition(focused, elapsedDays.current)
      : { x: target.lookAtX, y: target.lookAtY, z: target.lookAtZ };
    const p = coordinateMapper.prototypePosition(body.id, elapsedDays.current);
    const r = target.distance * Math.hypot(1, 0.6);
    textureDistance = Math.hypot(
      pivot.x + r * Math.sin(view.polar) * Math.sin(view.azimuth) - p.x,
      pivot.y + r * Math.cos(view.polar) - p.y,
      pivot.z + r * Math.sin(view.polar) * Math.cos(view.azimuth) - p.z,
    );
  }
  // Event-driven texture prefetch. The mesh's geometry LOD below follows the
  // actual rendered camera without React/store writes in the frame loop.
  const quality = surfaceQuality(
    projectedDiameterPx(sceneRadius, textureDistance, fov, viewport.height),
    viewport.width < 768,
    previousQuality.current,
  );
  previousQuality.current = quality;
  const liveGeometryQuality = useRef<ReturnType<typeof surfaceQuality>>('low');
  useFrame(({ camera, size }) => {
    const group = groupRef.current;
    if (!group) return;
    if (continuous) {
      const diameter = projectedDiameterPx(
        sceneRadius,
        camera.position.distanceTo(group.position),
        fov,
        size.height,
      );
      const next = surfaceQuality(diameter, size.width < 768, liveGeometryQuality.current);
      hitRef.current?.scale.setScalar(
        Math.max(1, MIN_HIT_TARGET_PX / Math.max(diameter, 0.01)) * (unitGeometries ? sceneRadius : 1),
      );
      liveGeometryQuality.current = next;
      group.userData.geometryLOD = next;
      if (surfaceRef.current && ['jupiter', 'saturn'].includes(body.parentId ?? '')) {
        surfaceRef.current.visible = !group.userData.distantPoint;
        if (haloRef.current) haloRef.current.visible = !group.userData.distantPoint;
      }
      if (surfaceRef.current && geometries.length)
        surfaceRef.current.geometry = geometries[next === 'high' ? 2 : next === 'medium' ? 1 : 0]!;
      sunDirection.copy(group.position).negate().normalize();
      return;
    }
    if (level === 'SOLAR_SYSTEM') sunDirection.copy(group.position).negate().normalize();
    else {
      const planetId = body.kind === 'planet' || body.kind === 'dwarf_planet' ? body.id : body.parentId;
      if (!planetId) return;
      const p = objectRegistry.positionOf(planetId, elapsedDays.current).position;
      sunDirection.set(-p.x, -p.z, -p.y).normalize();
    }
  });

  return (
    <group
      userData={{ atlasBodyId: body.id, geometryLOD: quality, sceneRadius }}
      ref={(group) => {
        groupRef.current = group;
        onRegister(group);
      }}
    >
      {body.kind === 'star' ? (
        <Sun radius={sceneRadius} reducedMotion={reducedMotion} {...(continuous ? { quality } : {})} />
      ) : (
        <mesh
          ref={surfaceRef}
          scale={unitGeometries ? sceneRadius : 1}
          userData={{
            surfaceBodyId: body.id,
            surfaceModel: !continuous || hasActiveMap(body.id) ? 'map' : 'procedural-v2',
          }}
          {...(continuous ? { geometry: geometries[0]! } : {})}
        >
          {!continuous && (
            <sphereGeometry
              args={[
                sceneRadius,
                continuous
                  ? quality === 'high'
                    ? 64
                    : quality === 'medium'
                      ? 40
                      : 16
                  : level === 'BODY_DETAIL'
                    ? viewport.width < 768
                      ? 40
                      : 64
                    : 32,
                continuous
                  ? quality === 'high'
                    ? 48
                    : quality === 'medium'
                      ? 28
                      : 12
                  : level === 'BODY_DETAIL'
                    ? viewport.width < 768
                      ? 28
                      : 48
                    : 24,
              ]}
            />
          )}
          <PlanetMaterial
            id={body.id}
            sunDirection={sunDirection}
            quality={quality}
            ringsVisible={ringsVisible}
            rotation={surfaceRotation}
            inspectionLight={inspectionLight}
            illustrated={continuous && surfaceStyle === 'illustrated'}
            observedMap={!continuous || hasActiveMap(body.id)}
          />
        </mesh>
      )}
      {continuous && body.kind !== 'star' && (
        <AtmosphereHalo
          ref={haloRef}
          id={body.id}
          radius={sceneRadius * Math.max(...prototypeShape(body.id))}
          sunDirection={sunDirection}
        />
      )}
      {continuous && body.id === 'earth' && surfaceStyle === 'illustrated' && (
        <IllustratedAtmosphere radius={sceneRadius} active />
      )}
      {body.id === 'earth' && (
        <EarthLayers
          radius={sceneRadius}
          quality={quality}
          sunDirection={sunDirection}
          inspectionLight={inspectionLight}
          rotation={surfaceRotation}
          visible={surfaceStyle !== 'illustrated'}
        />
      )}
      {hasRingModel(body.id) && (
        <PlanetRings
          id={body.id}
          radius={sceneRadius}
          sunDirection={sunDirection}
          inspectionLight={inspectionLight}
          visible={ringsVisible}
        />
      )}
      {!continuous && (
        <Html position={[0, sceneRadius * 1.6, 0]} center style={{ pointerEvents: 'none' }}>
          <span className="scene-body-label" aria-hidden="true">
            {body.names.ru}
          </span>
        </Html>
      )}

      {/* Invisible collar so a body only a few pixels wide is still clickable. */}
      <mesh
        ref={hitRef}
        raycast={(raycaster, intersections) => {
          // At overview,115 enlarged moon collars must not intercept the planet.
          if (continuous && ['jupiter', 'saturn'].includes(body.parentId ?? '')) {
            const focus = useEngineStore.getState().focusedId;
            if (
              focus !== body.parentId &&
              (!focus || objectRegistry.require(focus).body.parentId !== body.parentId)
            )
              return;
          }
          if (hitRef.current) Mesh.prototype.raycast.call(hitRef.current, raycaster, intersections);
        }}
        scale={unitGeometries ? sceneRadius : 1}
        {...(unitGeometries ? { geometry: unitGeometries[3]! } : {})}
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
        {!unitGeometries && (
          <sphereGeometry
            args={[
              continuous
                ? sceneRadius * Math.max(...prototypeShape(body.id))
                : Math.max(hitRadius, sceneRadius),
              12,
              8,
            ]}
          />
        )}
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
