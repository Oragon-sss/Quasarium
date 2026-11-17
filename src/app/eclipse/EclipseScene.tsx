import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import { DoubleSide, Vector3, Vector4, type Mesh } from 'three';
import { PlanetMaterial } from '@visual/bodies/PlanetMaterial';
import { Sun } from '@visual/sun/Sun';
import { eclipseState, moonDirection, umbraLengthEr, type EclipseInput } from '@core/eclipse/eclipseGeometry';

/**
 * Drawing of the eclipse (ADR-0010). Earth and Moon keep their true size ratio;
 * the Earth–Moon distance along the ecliptic is drawn ten times shorter, the
 * height above the ecliptic is not, so the shadow passes Earth exactly where
 * the real one would. The Sun is a distant marker. Shading of Earth comes from
 * the real-scale computation, never from this drawing.
 */
export const DRAWN_MOON_DISTANCE = 6;
const SUN_DRAWN = new Vector3(-16, 0, 0);
const SUN_DRAWN_RADIUS = 2.2;

function drawnMoon(input: EclipseInput) {
  const s = eclipseState(input);
  const k = DRAWN_MOON_DISTANCE / s.moonDistanceEr;
  return { s, k, position: new Vector3(s.moon.x * k, s.moon.y, s.moon.z * k) };
}

interface Cone {
  /** Distances from the Moon along the shadow axis, real Earth radii. */
  from: number;
  to: number;
  /** Radii at `from` and `to`, Earth radii (drawn at true size). */
  r0: number;
  r1: number;
}

/** Penumbra, umbra and (beyond its tip) antumbra, in real units. */
function shadowCones(input: EclipseInput) {
  const s = eclipseState(input);
  const dSunMoon = Math.hypot(s.moon.x - s.sun.x, s.moon.y, s.moon.z);
  const rPen = (d: number) => s.moon.r + (d * (s.sun.r + s.moon.r)) / dSunMoon;
  const rUmb = (d: number) => s.moon.r - (d * (s.sun.r - s.moon.r)) / dSunMoon;
  const k = DRAWN_MOON_DISTANCE / s.moonDistanceEr;
  const toEarth = -s.moon.x;
  // Cones stop at the drawn Earth surface, so the computed shading on Earth stays visible.
  const end = Math.max(0.1, toEarth - 1 / k);
  const tip = Math.min(umbraLengthEr(s), end);
  const cones: Array<Cone & { kind: 'penumbra' | 'umbra' | 'antumbra' }> = [
    { kind: 'penumbra', from: 0, to: end, r0: rPen(0), r1: rPen(end) },
    { kind: 'umbra', from: 0, to: tip, r0: rUmb(0), r1: Math.max(0, rUmb(tip)) },
  ];
  if (tip < end) cones.push({ kind: 'antumbra', from: tip, to: end, r0: 0, r1: Math.abs(rUmb(end)) });
  return { onSunSide: s.moon.x < 0, cones, k, labelRadius: rPen(toEarth * 0.55) };
}

const CONE_LOOK = {
  penumbra: { color: '#b9a8ff', opacity: 0.1 },
  umbra: { color: '#05030a', opacity: 0.55 },
  antumbra: { color: '#3a2a66', opacity: 0.3 },
} as const;

function Shadows({ input }: { input: EclipseInput }) {
  const { position } = drawnMoon(input);
  const { onSunSide, cones, k, labelRadius } = useMemo(() => shadowCones(input), [input]);
  if (!onSunSide) return null;
  return (
    <group>
      {cones.map((cone) => (
        // Cylinders run along y; rotated to point away from the Sun (+x).
        <mesh
          key={cone.kind}
          position={[position.x + ((cone.from + cone.to) / 2) * k, position.y, position.z]}
          rotation={[0, 0, -Math.PI / 2]}
        >
          <cylinderGeometry
            args={[
              Math.max(cone.r1, 0.001),
              Math.max(cone.r0, 0.001),
              (cone.to - cone.from) * k,
              48,
              1,
              true,
            ]}
          />
          <meshBasicMaterial
            color={CONE_LOOK[cone.kind].color}
            transparent
            opacity={CONE_LOOK[cone.kind].opacity}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
      ))}
      <Html position={[position.x * 0.45, position.y + labelRadius + 0.25, position.z]} center>
        <span className="eclipse-tag eclipse-tag-soft">полутень</span>
      </Html>
    </group>
  );
}

function Bodies({ input }: { input: EclipseInput }) {
  const sunDirection = useMemo(() => new Vector3(-1, 0, 0), []);
  const eclipse = useMemo(() => ({ sun: new Vector4(), moon: new Vector4() }), []);
  const moon = useRef<Mesh>(null);
  const { s, position } = drawnMoon(input);
  // Real-scale Sun and Moon for Earth's shading (Earth radii, Earth at origin).
  eclipse.sun.set(s.sun.x, s.sun.y, s.sun.z, s.sun.r);
  eclipse.moon.set(s.moon.x, s.moon.y, s.moon.z, s.moon.r);
  useFrame(() => moon.current?.position.copy(position));

  const orbit = useMemo(() => {
    const k = DRAWN_MOON_DISTANCE / s.moonDistanceEr;
    return Array.from({ length: 121 }, (_, i) => {
      const d = moonDirection(i * 3, input.nodeDeg);
      return new Vector3(d.x * s.moonDistanceEr * k, d.y * s.moonDistanceEr, d.z * s.moonDistanceEr * k);
    });
  }, [input.nodeDeg, s.moonDistanceEr]);

  return (
    <>
      <group position={SUN_DRAWN}>
        <Sun radius={SUN_DRAWN_RADIUS} reducedMotion={false} quality="low" />
        <Html position={[0, SUN_DRAWN_RADIUS + 1.4, 0]} center>
          <span className="eclipse-tag">Солнце</span>
        </Html>
      </group>
      <mesh>
        <sphereGeometry args={[1, 96, 64]} />
        <PlanetMaterial
          id="earth"
          sunDirection={sunDirection}
          quality="medium"
          rotation={200}
          inspectionLight={false}
          eclipse={eclipse}
        />
      </mesh>
      <Html position={[0, -1.45, 0]} center>
        <span className="eclipse-tag">Земля</span>
      </Html>
      <mesh ref={moon} position={position}>
        <sphereGeometry args={[s.moon.r, 48, 32]} />
        <PlanetMaterial
          id="moon"
          sunDirection={sunDirection}
          quality="low"
          rotation={0}
          inspectionLight={false}
        />
      </mesh>
      <Html position={[position.x, position.y + s.moon.r + 0.45, position.z]} center>
        <span className="eclipse-tag">Луна</span>
      </Html>
      <Line points={orbit} color="#b8aec9" lineWidth={1} transparent opacity={0.45} />
      {/* The ecliptic: the plane of Earth's orbit, seen edge-on as the Sun–Earth line. */}
      <Line
        points={[new Vector3(-40, 0, 0), new Vector3(8, 0, 0)]}
        color="#ffb45a"
        lineWidth={1}
        transparent
        opacity={0.25}
        dashed
        dashSize={0.6}
        gapSize={0.4}
      />
      <Shadows input={input} />
    </>
  );
}

export function EclipseScene({ input }: { input: EclipseInput }) {
  return (
    <Canvas camera={{ fov: 40, position: [-9, 2.6, 5.2], near: 0.05, far: 400 }} dpr={[1, 1.5]}>
      <ambientLight intensity={0.25} />
      <Bodies input={input} />
      <OrbitControls target={[-2.2, 0, 0]} enablePan={false} minDistance={4} maxDistance={60} />
    </Canvas>
  );
}
