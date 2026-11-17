import { Color } from 'three';

/**
 * Shared look of the two belts. Every particle has a size in scene units, so it
 * reads as a dot from afar and grows into a small sunlit rock up close instead
 * of fading out. Kepler-rate drift runs in the vertex shader.
 */
export const beltVertex = `
uniform float uTime, uYear, uDpr, uPxPerUnit, uMinPx, uMaxPx, uFarFloor;
attribute float aOrbit;
attribute float aSize;
varying float vNear;
varying float vCoverage;
varying float vFade;
varying float vSize;
varying vec3 vLight;
void main(){
  float angle=uTime*6.28318530718/(uYear*pow(aOrbit,1.5));
  vec3 p=vec3(cos(angle)*position.x-sin(angle)*position.z,position.y,sin(angle)*position.x+cos(angle)*position.z);
  vec4 world=modelMatrix*vec4(p,1.0);
  vec4 view=viewMatrix*world;
  float d=length(view.xyz);
  float px=aSize*uPxPerUnit/max(.001,d);
  // Never drawn below uMinPx: a sub-pixel particle keeps a soft, stable
  // footprint and loses brightness with its covered area instead of blinking
  // in and out as it crosses the pixel grid.
  float drawn=clamp(px,uMinPx,uMaxPx);
  vCoverage=mix(uFarFloor,1.0,clamp((px*px)/(uMinPx*uMinPx),0.0,1.0));
  // 0 for distant dots, 1 once a particle is several pixels wide.
  vNear=smoothstep(uMinPx*2.0,uMinPx*6.0,px);
  // Only particles right at the camera fade, so the belt never vanishes on approach.
  vFade=smoothstep(.2,1.2,d);
  vSize=drawn*uDpr;
  // The Sun is at the origin: light comes from the particle toward it.
  vLight=normalize((viewMatrix*vec4(-world.xyz,0.0)).xyz);
  gl_PointSize=vSize;
  gl_Position=projectionMatrix*view;
}`;

export const beltFragment = `
uniform vec3 uColor;
uniform float uFarAlpha;
varying float vNear;
varying float vCoverage;
varying float vFade;
varying float vSize;
varying vec3 vLight;
void main(){
  vec2 c=gl_PointCoord*2.0-1.0;
  float r2=dot(c,c);
  if(r2>=1.0) discard;
  // Far: a soft Gaussian dot. Near: a sunlit rock with a one-pixel antialiased rim.
  float soft=exp(-r2*3.0);
  float rim=1.0-smoothstep(1.0-2.0/max(vSize,2.0),1.0,sqrt(r2));
  vec3 n=vec3(c.x,-c.y,sqrt(1.0-r2));
  float lit=.22+.78*max(0.0,dot(n,vLight));
  float shade=mix(1.0,lit,vNear);
  float alpha=mix(soft,rim,vNear)*mix(uFarAlpha,.95,vNear)*vCoverage*vFade;
  if(alpha<.004) discard;
  gl_FragColor=vec4(uColor*shade,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function beltUniforms(color: string, year: number, farAlpha: number) {
  return {
    uTime: { value: 0 },
    uYear: { value: year },
    uDpr: { value: 1 },
    uPxPerUnit: { value: 600 },
    uMinPx: { value: 2.5 },
    uFarFloor: { value: 0.35 },
    uMaxPx: { value: 18 },
    uColor: { value: new Color(color) },
    uFarAlpha: { value: farAlpha },
  };
}

/** Pixels per scene unit at distance 1 for a perspective camera. */
export function pxPerUnit(viewportHeight: number, fovDeg: number): number {
  return viewportHeight / (2 * Math.tan((fovDeg * Math.PI) / 360));
}
