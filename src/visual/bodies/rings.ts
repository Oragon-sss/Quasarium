import { Euler, Matrix3, Matrix4, Vector3 } from 'three';

// Art-direction ratios, NOT observational radii, optical depth or pole angles.
export const ringModels = {
  saturn: { inner: 1.3, outer: 2.25, style: 1, color: '#b7a58a' },
  uranus: { inner: 1.68, outer: 2.0, style: 2, color: '#879295' },
} as const;
export const ringRotation = new Euler(-Math.PI / 2.7, 0, 0.2);
export const ringMatrix = new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromEuler(ringRotation));
export const ringNormal = new Vector3(0, 0, 1).applyMatrix3(ringMatrix);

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
float ringDensity(float radius, vec2 bounds, float style) {
  if(radius <= bounds.x || radius >= bounds.y) return 0.0;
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
  float radius=length(point+distance*light);
  return 1.0-.82*ringDensity(radius,bounds,style);
}
float planetTransmission(vec3 point, vec3 light){
  float distance=-dot(point,light);
  if(distance<=0.0) return 1.0;
  float closest=length(point+distance*light);
  return .12+.88*smoothstep(.97,1.03,closest);
}`;
