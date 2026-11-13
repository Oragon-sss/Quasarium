import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { type Group } from 'three';
import { coordinateMapper, PROTOTYPE_IDS, isSchematicBody } from '@core/scale/CoordinateMapper';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { useEngineStore } from '@core/engine/engineStore';

/** Persistent orbit curves; the Moon's curve travels with Earth, not the camera. */
export function PrototypeOrbits({ clock }: { clock: MutableRefObject<number> }) {
  const groups = useRef(new Map<string, Group>());
  const points = useMemo(
    () =>
      PROTOTYPE_IDS.filter((id) => id !== 'sun' && !isSchematicBody(id)).map((id) => {
        const period = objectRegistry.require(id).body.orbit!.orbitalPeriodDays!;
        const positions = new Float32Array(192 * 3);
        for (let i = 0; i < 192; i++) {
          const p = coordinateMapper.prototypeLocalPosition(id, (period * i) / 192);
          positions.set([p.x, p.y, p.z], i * 3);
        }
        return { id, parent: objectRegistry.require(id).body.parentId!, positions };
      }),
    [],
  );
  useFrame(() => {
    for (const path of points) {
      const p = coordinateMapper.prototypePosition(path.parent, clock.current);
      const group = groups.current.get(path.id);
      if (!group) continue;
      group.position.set(p.x, p.y, p.z);
      // Large irregular families show a selected/hovered path, not a tangle of107 curves.
      if (['jupiter', 'saturn'].includes(path.parent)) {
        const s = useEngineStore.getState();
        const inner =
          path.parent === 'saturn'
            ? ['titan', 'enceladus', 'rhea', 'dione', 'iapetus', 'mimas', 'tethys', 'hyperion'].includes(
                path.id,
              )
            : [
                'io',
                'europa',
                'ganymede',
                'callisto',
                'jupiter-iau-5',
                'jupiter-iau-14',
                'jupiter-iau-15',
                'jupiter-iau-16',
              ].includes(path.id);
        const focus = s.focusedId ? objectRegistry.require(s.focusedId).body : null;
        group.visible =
          path.id === s.focusedId ||
          path.id === s.hoveredId ||
          (inner && (focus?.id === path.parent || focus?.parentId === path.parent));
      }
    }
  });
  const curve = (positions: Float32Array) => (
    <lineLoop raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#B8AEC9" transparent opacity={0.13} depthWrite={false} />
    </lineLoop>
  );
  return (
    <group>
      {points.map((path) => (
        <group
          key={path.id}
          userData={{ orbitBodyId: path.id, orbitParent: path.parent }}
          ref={(group) => {
            if (group) groups.current.set(path.id, group);
            else groups.current.delete(path.id);
          }}
        >
          {curve(path.positions)}
        </group>
      ))}
    </group>
  );
}
