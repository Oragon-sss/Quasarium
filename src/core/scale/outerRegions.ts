import { coordinateMapper } from './CoordinateMapper';
import { AU_KM } from './mainBelt';
import { HELIOSPHERE, KUIPER_REGION } from '@data/structures';

export const KUIPER_MAX_POINTS = 2400;
export const OORT_MAX_POINTS = 1800;

export const KUIPER_DISCLOSURE =
  'Пояс Койпера — учебная выборка точек между 30 и 50 а. е.: распределение условное, это не каталог и не положения объектов на сегодня. Расстояния сжаты, как и у планет.';
export const HELIOSPHERE_DISCLOSURE =
  'Гелиосфера показана схематичным шаром радиусом около 120 а. е. На самом деле это вытянутый «пузырь», и его размер меняется вместе с активностью Солнца.';
export const OORT_DISCLOSURE =
  'Облако Оорта нарисовано схемой и сильно придвинуто: в действительности оно в десятки и сотни раз дальше гелиосферы (от 5 000 до 100 000 а. е.). Отдельных объектов облака никто не видел — его существование выведено из орбит комет.';

function rng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Scene radius of the schematic heliosphere (same √-compression as the planets). */
export function heliosphereRadius(): number {
  return coordinateMapper.prototypeHeliocentricDistance(HELIOSPHERE.schematicRadiusAU * AU_KM);
}

/**
 * Kuiper Belt sample. Most points sit in the 40–50 AU classical region in a
 * thin disc; the rest spread over 30–50 AU with larger tilts ("hot" objects).
 * Positions are illustrative; `axes` (AU) drives Kepler-rate drift in the shader.
 */
export function createKuiperBelt(count = KUIPER_MAX_POINTS, seed = 0x6b42) {
  if (!Number.isInteger(count) || count < 1 || count > KUIPER_MAX_POINTS)
    throw new RangeError('invalid Kuiper sample size');
  const random = rng(seed);
  const positions = new Float32Array(count * 3);
  const axes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const cold = random() < 0.6;
    const au = cold
      ? KUIPER_REGION.classicalInnerAU + random() * (KUIPER_REGION.outerAU - KUIPER_REGION.classicalInnerAU)
      : KUIPER_REGION.innerAU + random() * (KUIPER_REGION.outerAU - KUIPER_REGION.innerAU);
    const radius = coordinateMapper.prototypeHeliocentricDistance(au * AU_KM);
    const angle = random() * Math.PI * 2;
    const tilt = (random() - 0.5) * (cold ? 0.06 : 0.32);
    positions[i * 3] = radius * Math.cos(angle) * Math.cos(tilt);
    positions[i * 3 + 1] = radius * Math.sin(tilt);
    positions[i * 3 + 2] = radius * Math.sin(angle) * Math.cos(tilt);
    axes[i] = au;
  }
  return { positions, axes };
}

/** Schematic Oort shell just outside the heliosphere; NOT to scale (see OORT_DISCLOSURE). */
export function createOortCloud(count = OORT_MAX_POINTS, seed = 0x0047) {
  if (!Number.isInteger(count) || count < 1 || count > OORT_MAX_POINTS)
    throw new RangeError('invalid Oort sample size');
  const random = rng(seed);
  const inner = heliosphereRadius() * 1.35;
  const outer = heliosphereRadius() * 2.4;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const z = random() * 2 - 1;
    const phi = random() * Math.PI * 2;
    const r = inner + (outer - inner) * Math.cbrt(random());
    const s = Math.sqrt(1 - z * z);
    positions[i * 3] = r * s * Math.cos(phi);
    positions[i * 3 + 1] = r * z;
    positions[i * 3 + 2] = r * s * Math.sin(phi);
  }
  return { positions, inner, outer };
}
