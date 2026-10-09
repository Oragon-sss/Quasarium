import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { type Group } from 'three';
import { coordinateMapper } from '@core/scale/CoordinateMapper';
import { objectRegistry } from '@core/engine/ObjectRegistry';

/** Persistent orbit curves; the Moon's curve travels with Earth, not the camera. */
export function PrototypeOrbits({ clock }: { clock: MutableRefObject<number> }) {
  const moon = useRef<Group>(null);
  const points = useMemo(
    () =>
      ['earth', 'moon'].map((id) => {
        const period = objectRegistry.require(id).body.orbit!.orbitalPeriodDays!;
        const positions = new Float32Array(192 * 3);
        for (let i = 0; i < 192; i++) {
          const p = coordinateMapper.prototypeLocalPosition(id, (period * i) / 192);
          positions.set([p.x, p.y, p.z], i * 3);
        }
        return positions;
      }),
    [],
  );
  useFrame(() => {
    const p = coordinateMapper.prototypePosition('earth', clock.current);
    moon.current?.position.set(p.x, p.y, p.z);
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
      {curve(points[0]!)}
      <group ref={moon}>{curve(points[1]!)}</group>
    </group>
  );
}
