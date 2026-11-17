import { coordinateMapper } from './CoordinateMapper';
import { BELT_REGION } from '@data/structures';

export const AU_KM = 149597870.7;
export const BELT_MAX_POINTS = 6000;
/** Drawn on narrow screens. */
export const BELT_MOBILE_POINTS = 2500;
export const BELT_MODEL = 'statistical-main-belt-v2';
export const BELT_DISCLOSURE =
  'Пояс — учебная выборка: частицы увеличены, их распределение и размеры условные; это не полный каталог и не положения астероидов на сегодня.';
/**
 * Elevation of a point at longitude `angle` on an orbit with a random node and
 * a half-normal inclination of scale `sigmaDeg`, capped at `maxDeg`.
 */
export function orbitElevation(
  random: () => number,
  sigmaDeg: number,
  maxDeg: number,
  angle: number,
): number {
  const gauss = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const inclination = (Math.min(maxDeg, Math.abs(gauss) * sigmaDeg) * Math.PI) / 180;
  const node = random() * Math.PI * 2;
  return Math.asin(Math.sin(inclination) * Math.sin(angle - node));
}
/** Fixed illustrative sample; no bodies, textures or meshes are created per asteroid. */
export function createMainBelt(count = BELT_MAX_POINTS, seed = 0x51a7) {
  if (!Number.isInteger(count) || count < 1 || count > BELT_MAX_POINTS)
    throw new RangeError('invalid belt sample size');
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const positions = new Float32Array(count * 3);
  const axes = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const au = BELT_REGION.innerAU + random() * (BELT_REGION.outerAU - BELT_REGION.innerAU);
    const radius = coordinateMapper.prototypeHeliocentricDistance(au * AU_KM);
    const angle = random() * Math.PI * 2;
    // Each particle sits on its own inclined orbit (illustrative spread, ~8° typical,
    // capped at 25°), so the belt is a thick torus and bodies like Ceres sit inside it.
    const elevation = orbitElevation(random, 8, 25, angle);
    positions[i * 3] = radius * Math.cos(elevation) * Math.cos(angle);
    positions[i * 3 + 1] = radius * Math.sin(elevation);
    positions[i * 3 + 2] = radius * Math.cos(elevation) * Math.sin(angle);
    axes[i] = au;
    // Display size in scene units (Earth radius = 1): many small, few large rocks.
    sizes[i] = 0.025 + 0.12 * Math.pow(random(), 3);
  }
  return { positions, axes, sizes };
}
