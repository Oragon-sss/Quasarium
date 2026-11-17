import { coordinateMapper } from './CoordinateMapper';
import { AU_KM, orbitElevation } from './mainBelt';
import { KUIPER_REGION } from '@data/structures';

export const KUIPER_MAX_POINTS = 9000;
/** Drawn on narrow screens. */
export const KUIPER_MOBILE_POINTS = 3500;

export const KUIPER_DISCLOSURE =
  'Пояс Койпера — учебная выборка точек между 30 и 50 а. е.: распределение и размеры частиц условные, это не каталог и не положения объектов на сегодня. Расстояния сжаты, как и у планет.';

function rng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Outer edge of the drawn Kuiper Belt in scene units (camera far plane). */
export function kuiperExtent(): number {
  return coordinateMapper.prototypeHeliocentricDistance(KUIPER_REGION.outerAU * AU_KM) * 1.05;
}

/**
 * Kuiper Belt sample. Most points sit in the 40–50 AU classical region in a
 * thin disc; the rest spread over 30–50 AU with larger tilts ("hot" objects).
 * Positions are illustrative; `axes` (AU) drives Kepler-rate drift in the
 * shader; `sizes` are display sizes in scene units, not measured diameters.
 */
export function createKuiperBelt(count = KUIPER_MAX_POINTS, seed = 0x6b42) {
  if (!Number.isInteger(count) || count < 1 || count > KUIPER_MAX_POINTS)
    throw new RangeError('invalid Kuiper sample size');
  const random = rng(seed);
  const positions = new Float32Array(count * 3);
  const axes = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const cold = random() < 0.6;
    const au = cold
      ? KUIPER_REGION.classicalInnerAU + random() * (KUIPER_REGION.outerAU - KUIPER_REGION.classicalInnerAU)
      : KUIPER_REGION.innerAU + random() * (KUIPER_REGION.outerAU - KUIPER_REGION.innerAU);
    const radius = coordinateMapper.prototypeHeliocentricDistance(au * AU_KM);
    const angle = random() * Math.PI * 2;
    // Cold classical objects lie in a thin disc; "hot" ones are strongly inclined.
    const tilt = cold ? orbitElevation(random, 2, 6, angle) : orbitElevation(random, 12, 35, angle);
    positions[i * 3] = radius * Math.cos(angle) * Math.cos(tilt);
    positions[i * 3 + 1] = radius * Math.sin(tilt);
    positions[i * 3 + 2] = radius * Math.sin(angle) * Math.cos(tilt);
    axes[i] = au;
    // Many small, few large: a steep display-size distribution.
    sizes[i] = 0.12 + 0.5 * Math.pow(random(), 3);
  }
  return { positions, axes, sizes };
}
