import { useMemo, useRef, type ComponentRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import { FREE_POSE, type CameraPose } from './tour';
import { DoubleSide, Quaternion, Vector3, Vector4, type Mesh } from 'three';
import { PlanetMaterial } from '@visual/bodies/PlanetMaterial';
import { Sun } from '@visual/sun/Sun';
import {
  earthTiltDeg,
  eclipseState,
  EXAMPLE_LATITUDE_DEG,
  EXAMPLE_LONGITUDE_DEG,
  moonDirection,
  umbraLengthEr,
  type EclipseInput,
} from '@core/eclipse/eclipseGeometry';

/**
 * Drawing of the eclipse (ADR-0010). Earth and Moon keep their true size ratio;
 * the Earth–Moon distance along the ecliptic is drawn ten times shorter, the
 * height above the ecliptic is not, so the shadow passes Earth exactly where
 * the real one would. The Sun is a distant marker. Shading of Earth comes from
 * the real-scale computation, never from this drawing.
 */
export const DRAWN_MOON_DISTANCE = 6;
/**
 * The Sun marker sits level with the example shadow line over Russia, so at
 * the example eclipse the Sun, the Moon and the shadow spot are drawn on one
 * straight line (the real Sun is so far away that its rays are parallel).
 */
const SUN_DRAWN = new Vector3(-16, Math.sin(((EXAMPLE_LATITUDE_DEG - earthTiltDeg()) * Math.PI) / 180), 0);
/** Texture turn (degrees) that puts Moscow's longitude on the subsolar meridian. */
const EARTH_TEXTURE_TURN = 180 + EXAMPLE_LONGITUDE_DEG;
const SUN_DRAWN_RADIUS = 2.2;

function drawnMoon(input: EclipseInput) {
  const s = eclipseState(input);
  const k = DRAWN_MOON_DISTANCE / s.moonDistanceEr;
  return { s, k, position: new Vector3(s.moon.x * k, s.moon.y, s.moon.z * k) };
}

interface Cone {
  /** Drawn distances from the Moon along the shadow axis. */
  from: number;
  to: number;
  /** Radii at `from` and `to`, Earth radii (drawn at true size). */
  r0: number;
  r1: number;
}

/**
 * Penumbra, umbra and (beyond its tip) antumbra, drawn along the straight line
 * from the drawn Sun through the Moon. They end where that line meets Earth,
 * or run on past Earth when the shadow misses. Radii use real distances.
 */
function shadowCones(input: EclipseInput) {
  const s = eclipseState(input);
  const { position } = drawnMoon(input);
  const dir = position.clone().sub(SUN_DRAWN).normalize();
  // Ray from the Moon along `dir` against the unit Earth at the origin.
  const b = position.dot(dir);
  const c = position.lengthSq() - 1;
  const disc = b * b - c;
  const tHit = disc > 0 ? -b - Math.sqrt(disc) : -1;
  const hits = tHit > 0;
  const drawnLength = hits ? tHit : Math.max(4, -b + 3);

  const dSunMoon = Math.hypot(s.moon.x - s.sun.x, s.moon.y, s.moon.z);
  const rPen = (d: number) => s.moon.r + (d * (s.sun.r + s.moon.r)) / dSunMoon;
  const rUmb = (d: number) => s.moon.r - (d * (s.sun.r - s.moon.r)) / dSunMoon;
  const miss = Math.hypot(s.moon.y, s.moon.z);
  const along = -s.moon.x;
  const endReal = hits ? along - Math.sqrt(Math.max(0, 1 - miss * miss)) : along + 2;
  const scale = drawnLength / endReal;
  const tipReal = Math.min(umbraLengthEr(s), endReal);
  const cones: Array<Cone & { kind: 'penumbra' | 'umbra' | 'antumbra' }> = [
    { kind: 'penumbra', from: 0, to: drawnLength, r0: rPen(0), r1: rPen(endReal) },
    { kind: 'umbra', from: 0, to: tipReal * scale, r0: rUmb(0), r1: Math.max(0, rUmb(tipReal)) },
  ];
  if (tipReal < endReal)
    cones.push({
      kind: 'antumbra',
      from: tipReal * scale,
      to: drawnLength,
      r0: 0,
      r1: Math.abs(rUmb(endReal)),
    });
  const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir);
  const end = position.clone().addScaledVector(dir, drawnLength);
  return { onSunSide: s.moon.x < 0, cones, quaternion, end, labelRadius: rPen(endReal * 0.55), position };
}

const CONE_LOOK = {
  penumbra: { color: '#b9a8ff', opacity: 0.1 },
  umbra: { color: '#05030a', opacity: 0.55 },
  antumbra: { color: '#3a2a66', opacity: 0.3 },
} as const;

function Shadows({ input }: { input: EclipseInput }) {
  const { onSunSide, cones, quaternion, end, labelRadius, position } = useMemo(
    () => shadowCones(input),
    [input],
  );
  if (!onSunSide) return null;
  return (
    <group>
      {/* One straight line: centre of the Sun → centre of the Moon → shadow. */}
      <Line
        points={[SUN_DRAWN, end]}
        color="#ffb45a"
        lineWidth={1.2}
        transparent
        opacity={0.55}
        dashed
        dashSize={0.5}
        gapSize={0.35}
      />
      <group position={position} quaternion={quaternion}>
        {cones.map((cone) => (
          // Cylinders run along local +y, which points away from the Sun.
          <mesh key={cone.kind} position={[0, (cone.from + cone.to) / 2, 0]}>
            <cylinderGeometry
              args={[Math.max(cone.r1, 0.001), Math.max(cone.r0, 0.001), cone.to - cone.from, 48, 1, true]}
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
        <Html position={[labelRadius + 0.3, (cones[0]?.to ?? 0) * 0.5, 0]} center>
          <span className="eclipse-tag eclipse-tag-soft">полутень</span>
        </Html>
      </group>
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
      {/* June solstice: the north pole leans toward the Sun by the atlas axial tilt. */}
      <mesh rotation={[0, 0, (earthTiltDeg() * Math.PI) / 180]}>
        <sphereGeometry args={[1, 96, 64]} />
        <PlanetMaterial
          id="earth"
          sunDirection={sunDirection}
          quality="medium"
          rotation={EARTH_TEXTURE_TURN}
          inspectionLight={false}
          eclipse={eclipse}
        />
      </mesh>
      <Html position={[0, -1.4, 0.35]} center>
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
      <Shadows input={input} />
    </>
  );
}

/**
 * During the guided tour the camera eases toward each step's pose; in free
 * play it is left to OrbitControls. No React state is touched per frame.
 */
type OrbitControlsImpl = ComponentRef<typeof OrbitControls>;

function CameraDirector({
  pose,
  controls,
}: {
  pose: CameraPose | null;
  controls: RefObject<OrbitControlsImpl | null>;
}) {
  const camera = useThree((state) => state.camera);
  const target = useMemo(() => new Vector3(), []);
  const position = useMemo(() => new Vector3(), []);
  useFrame((_, delta) => {
    const orbit = controls.current;
    if (!pose || !orbit) return;
    const t = 1 - Math.exp(-1.4 * Math.min(delta, 0.1));
    position.set(...pose.position);
    target.set(...pose.target);
    camera.position.lerp(position, t);
    orbit.target.lerp(target, t);
    orbit.update();
  });
  return null;
}

export function EclipseScene({ input, pose }: { input: EclipseInput; pose: CameraPose | null }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const start = pose ?? FREE_POSE;
  return (
    <Canvas camera={{ fov: 40, position: start.position, near: 0.05, far: 400 }} dpr={[1, 1.5]}>
      <ambientLight intensity={0.25} />
      <Bodies input={input} />
      <OrbitControls
        ref={controls}
        target={start.target}
        enabled={!pose}
        enablePan={false}
        minDistance={4}
        maxDistance={60}
      />
      <CameraDirector pose={pose} controls={controls} />
    </Canvas>
  );
}
