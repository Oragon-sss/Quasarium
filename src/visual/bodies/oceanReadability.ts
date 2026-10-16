// Linear-light display correction of the source's near-black blue ocean fill.
// No geographic mask is invented: neutral black and green land are untouched.
export const OCEAN_FLOOR = [0.012, 0.065, 0.16] as const;
const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function readableOcean(color: readonly number[]): number[] {
  const [r = 0, g = 0, b = 0] = color;
  const blue = (b - Math.max(r, g)) / Math.max(b, 0.0001);
  const weight = smooth(0.22, 0.48, blue) * (1 - smooth(0.012, 0.035, Math.max(r, g, b)));
  return [r, g, b].map((value, index) => value + weight * (Math.max(value, OCEAN_FLOOR[index]!) - value));
}
export const oceanReadabilityGLSL = `
vec3 readableOcean(vec3 color) {
  float blue=(color.b-max(color.r,color.g))/max(color.b,.0001);
  float weight=smoothstep(.22,.48,blue)*(1.-smoothstep(.012,.035,max(color.r,max(color.g,color.b))));
  return mix(color,max(color,vec3(${OCEAN_FLOOR.join(',')})),weight);
}`;
