import { coordinateMapper } from './CoordinateMapper';
import { BELT_REGION } from '@data/structures';

export const AU_KM = 149597870.7;
export const BELT_MAX_POINTS = 1536;
export const BELT_MODEL = 'statistical-main-belt-v1';
export const BELT_DISCLOSURE =
  'Пояс — учебная выборка: точки увеличены, распределение условное; это не полный каталог и не положения астероидов на сегодня.';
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
  for (let i = 0; i < count; i++) {
    const au = BELT_REGION.innerAU + random() * (BELT_REGION.outerAU - BELT_REGION.innerAU);
    const radius = coordinateMapper.prototypeHeliocentricDistance(au * AU_KM);
    const angle = random() * Math.PI * 2;
    positions[i * 3] = radius * Math.cos(angle);
    positions[i * 3 + 1] = (random() - 0.5) * radius * 0.045;
    positions[i * 3 + 2] = radius * Math.sin(angle);
    axes[i] = au;
  }
  return { positions, axes };
}
