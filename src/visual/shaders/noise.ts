/** Seam-free object-space noise shared by the procedural materials. */
export const noiseGLSL = `
float hash3(vec3 p) { return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float noise3(vec3 p) {
  vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),
    mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),
    mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p) {
  float n=0.0, w=0.5;
  for(int i=0;i<5;i++) { n+=w*noise3(p); p=p*2.03+vec3(13.2,7.1,5.7); w*=0.5; }
  return n;
}`;

export const sphereVertex = `
varying vec3 vPosition;
varying vec3 vNormal;
varying vec3 vView;
varying vec2 vUv;
void main() {
  vUv=uv;
  vPosition=normalize(position); vNormal=normalize(normalMatrix*normal);
  vec4 mv=modelViewMatrix*vec4(position,1.0); vView=normalize(-mv.xyz);
  gl_Position=projectionMatrix*mv;
}`;
