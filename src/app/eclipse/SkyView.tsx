import type { EclipseState } from '@core/eclipse/eclipseGeometry';

type V = { x: number; y: number; z: number };
const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const norm = (a: V): V => {
  const l = Math.hypot(a.x, a.y, a.z);
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: V, b: V): V => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

/**
 * "View from Earth": the Sun and the Moon on the sky of the observer nearest
 * the shadow, with their true angular sizes and separation.
 */
export function SkyView({ state }: { state: EclipseState }) {
  const size = 132;
  const sunPx = 34;
  const a = norm(sub(state.sun, state.observer));
  const b = norm(sub(state.moon, state.observer));
  const up = { x: 0, y: 1, z: 0 };
  const e1 = norm(cross(a, up));
  const e2 = cross(e1, a);
  const scale = sunPx / state.sunAngular;
  const dx = dot(sub(b, a), e1) * scale;
  const dy = dot(sub(b, a), e2) * scale;
  const moonPx = (state.moonAngular / state.sunAngular) * sunPx;
  const facing = dot(a, b) > 0;
  // Daylight fades with the share of the Sun still visible.
  const v = state.visible;
  const sky = `rgb(${Math.round(20 + 70 * v)} ${Math.round(24 + 120 * v)} ${Math.round(60 + 160 * v)})`;
  return (
    <svg
      className="eclipse-sky"
      viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
      width={size}
      height={size}
      role="img"
      aria-label={`Вид с Земли: видно ${Math.round(v * 100)}% солнечного диска`}
    >
      <defs>
        <radialGradient id="eclipse-corona">
          <stop offset="55%" stopColor="#fff6d8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fff6d8" stopOpacity="0" />
        </radialGradient>
        <clipPath id="eclipse-frame">
          <circle r={size / 2 - 2} />
        </clipPath>
      </defs>
      <g clipPath="url(#eclipse-frame)">
        <rect x={-size / 2} y={-size / 2} width={size} height={size} fill={sky} />
        {state.kind === 'total' && <circle r={sunPx * 1.9} fill="url(#eclipse-corona)" />}
        <circle r={sunPx} fill="#ffd27a" />
        {facing && Math.hypot(dx, dy) < size && <circle cx={dx} cy={-dy} r={moonPx} fill="#14121a" />}
      </g>
      <circle r={size / 2 - 2} fill="none" stroke="rgb(246 242 255 / 20%)" />
    </svg>
  );
}
