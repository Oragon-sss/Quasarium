import { useEffect, useMemo } from 'react';
import { createOrbitGeometry } from './orbitGeometry';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { useEngineStore } from '@core/engine/engineStore';
import { coordinateMapper } from '@core/scale/CoordinateMapper';

export function OrbitPaths() {
  const level = useEngineStore((state) => state.scale.level);
  const focusedId = useEngineStore((state) => state.focusedId);
  const paths = useMemo(() => {
    if (level === 'BODY_DETAIL' || (level === 'SOLAR_SYSTEM' && focusedId === objectRegistry.root.id))
      return [];
    return objectRegistry.visibleAt(level, focusedId).flatMap((body) => {
      const period = body.orbit?.orbitalPeriodDays;
      if (!period || (level !== 'SOLAR_SYSTEM' && body.id === focusedId)) return [];
      const positions = new Float32Array(192 * 3);
      for (let i = 0; i < 192; i++) {
        const p = coordinateMapper.toScene(
          objectRegistry.positionOf(body.id, (period * i) / 192).position,
          level,
        );
        positions.set([p.x, p.z, p.y], i * 3);
      }
      return [{ id: body.id, positions }];
    });
  }, [level, focusedId]);
  return (
    <group>
      {paths.map((path) => (
        <OrbitLine key={path.id} positions={path.positions} />
      ))}
    </group>
  );
}

function OrbitLine({ positions }: { positions: Float32Array }) {
  const geometry = useMemo(() => createOrbitGeometry(positions), [positions]);
  // Primitives are not auto-disposed by R3F. Dispose the whole object while its
  // attributes are still attached, including replacements with the same key.
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineLoop raycast={() => null}>
      <primitive object={geometry} attach="geometry" />
      <lineBasicMaterial color="#B8AEC9" transparent opacity={0.19} depthWrite={false} />
    </lineLoop>
  );
}
