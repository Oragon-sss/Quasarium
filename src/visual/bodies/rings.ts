import { Euler, Matrix3, Matrix4, Vector2, Vector3 } from 'three';
import { ringBands, ringLayouts, type RingBodyId } from '@core/scale/ringLayout';
export { hasRingModel } from '@core/scale/ringLayout';

// Opacity/colour/tilts are illustrative. New radial positions are sourced in data/structures.ts.
export const ringModels = {
  saturn: { ...ringLayouts.saturn, style: 1, color: '#b7a58a' },
  uranus: { ...ringLayouts.uranus, style: 2, color: '#879295' },
  jupiter: { ...ringLayouts.jupiter, style: 3, color: '#b0a597' },
  neptune: { ...ringLayouts.neptune, style: 4, color: '#96a9bc' },
} as const;
export const ringRotation = new Euler(-Math.PI / 2.7, 0, 0.2);
export const ringMatrix = new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromEuler(ringRotation));
export const ringNormal = new Vector3(0, 0, 1).applyMatrix3(ringMatrix);
export const ringTransforms = Object.fromEntries(
  Object.entries(ringLayouts).map(([id, layout]) => {
    const rotation = new Euler(layout.tilt, 0, layout.azimuth);
    const matrix = new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromEuler(rotation));
    return [
      id,
      {
        rotation,
        matrix,
        normal: new Vector3(0, 0, 1).applyMatrix3(matrix),
        axisX: new Vector3(1, 0, 0).applyMatrix3(matrix),
        axisY: new Vector3(0, 1, 0).applyMatrix3(matrix),
      },
    ];
  }),
) as Record<
  RingBodyId,
  { rotation: Euler; matrix: Matrix3; normal: Vector3; axisX: Vector3; axisY: Vector3 }
>;
export function ringProfileUniforms(id: string) {
  const key = Object.hasOwn(ringModels, id) ? (id as RingBodyId) : 'saturn';
  const values = ringBands(key);
  return {
    uRingBands: { value: Array.from({ length: 6 }, (_, i) => new Vector2(...(values[i] ?? [0, 0]))) },
    uRingAxisX: { value: ringTransforms[key].axisX },
    uRingAxisY: { value: ringTransforms[key].axisY },
  };
}

/** Geometric reference for parallel sunlight; positions in planet radii. */
export function planetOccludesRing(point: Vector3, sun: Vector3): boolean {
  const light = sun.clone().normalize();
  const distance = -point.dot(light);
  return distance > 0 && point.clone().addScaledVector(light, distance).lengthSq() < 1;
}
export function ringRayRadius(point: Vector3, sun: Vector3, normal = ringNormal): number | null {
  const light = sun.clone().normalize();
  const denominator = light.dot(normal);
  if (Math.abs(denominator) < 0.0001) return null;
  const distance = -point.dot(normal) / denominator;
  if (distance <= 0) return null;
  return point.clone().addScaledVector(light, distance).length();
}

// Shared by both receivers: gaps are transparent and cannot cast solid bands.
export const ringShadowGLSL = `
uniform vec2 uRingBands[6];
uniform vec3 uRingAxisX,uRingAxisY;
float ringBand(float radius,vec2 band,float footprint){
  float width=max(band.y,max(footprint*1.5,.0075));
  return 1.0-smoothstep(width*.3,width,abs(radius-band.x));
}
float ringDensity(vec3 point, vec2 bounds, float style) {
  float radius=length(point);
  float radialFootprint=max(fwidth(radius),.0001);
  if(radius <= bounds.x || radius >= bounds.y) return 0.0;
  if(style>3.5){
    float angle=atan(dot(point,uRingAxisY),dot(point,uRingAxisX));
    // Representative clumps, deliberately not today's arc longitudes/photometry.
    float arc=exp(-pow(atan(sin(angle-.4),cos(angle-.4))/.055,2.0))
      +.7*exp(-pow(atan(sin(angle-.56),cos(angle-.56))/.025,2.0))
      +.65*exp(-pow(atan(sin(angle-.60),cos(angle-.60))/.025,2.0))
      +.45*exp(-pow(atan(sin(angle-.80),cos(angle-.80))/.03,2.0))
      +.25*exp(-pow(atan(sin(angle-.93),cos(angle-.93))/.02,2.0));
    return .035*ringBand(radius,uRingBands[0],radialFootprint)+.18*ringBand(radius,uRingBands[1],radialFootprint)
      +.025*ringBand(radius,uRingBands[2],radialFootprint)+.12*ringBand(radius,uRingBands[3],radialFootprint)
      +.06*ringBand(radius,uRingBands[4],radialFootprint)+(.22+.48*arc)*ringBand(radius,uRingBands[5],radialFootprint);
  }
  if(style>2.5){
    return .035*ringBand(radius,uRingBands[0],radialFootprint)+.22*ringBand(radius,uRingBands[1],radialFootprint)
      +.028*ringBand(radius,uRingBands[2],radialFootprint);
  }
  float t=(radius-bounds.x)/(bounds.y-bounds.x);
  float footprint=max(fwidth(t),.0001);
  float edge=smoothstep(0.0,.025,t)*(1.0-smoothstep(.975,1.0,t));
  if(style>1.5){
    float phase=abs(fract(t*10.0+.5)-.5);
    float blur=footprint*10.0;
    float lanes=1.0-smoothstep(.10-blur,.10+blur,phase);
    return edge*(.03+.6*lanes);
  }
  // Filter radial harmonics at their pixel footprint, preventing moire/dots
  // when a thin annulus is minified. Compute derivatives before fract above.
  float grain=.78+.14*sin(t*62.831853)*exp(-.5*pow(footprint*62.831853,2.0))
    +.08*sin(t*125.663706)*exp(-.5*pow(footprint*125.663706,2.0));
  float gap=1.0-smoothstep(.59,.61,t)*(1.0-smoothstep(.65,.67,t));
  return edge*grain*gap*.72;
}
float ringTransmission(vec3 point, vec3 light, vec3 normal, vec2 bounds, float style) {
  float denominator=dot(light,normal);
  if(abs(denominator)<.0001) return 1.0;
  float distance=-dot(point,normal)/denominator;
  if(distance<=0.0) return 1.0;
  return 1.0-.82*ringDensity(point+distance*light,bounds,style);
}
float planetTransmission(vec3 point, vec3 light){
  float distance=-dot(point,light);
  if(distance<=0.0) return 1.0;
  float closest=length(point+distance*light);
  return .12+.88*smoothstep(.97,1.03,closest);
}`;
