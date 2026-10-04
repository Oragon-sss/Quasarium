import { useMemo } from 'react';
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
        <lineLoop key={path.id} raycast={() => null}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[path.positions, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#B8AEC9" transparent opacity={0.19} depthWrite={false} />
        </lineLoop>
      ))}
    </group>
  );
}
