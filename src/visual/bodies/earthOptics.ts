/** Visual approximation, not a measured water mask or radiative-transfer solver. */
export const WATER_F0 = 0.0204;
export function waterFresnel(cosine: number): number {
  return WATER_F0 + (1 - WATER_F0) * (1 - Math.max(0, Math.min(1, cosine))) ** 5;
}
export const earthVertex = `
varying vec2 vUv;
varying vec3 vPosition, vNormal, vView, vWorldNormal, vWorldView;
void main(){
  vUv=uv; vPosition=normalize(position);
  vNormal=normalize(normalMatrix*normal);
  vec4 world=modelMatrix*vec4(position,1.0);
  vWorldNormal=normalize(mat3(modelMatrix)*normal);
  vWorldView=cameraPosition-world.xyz;
  vec4 mv=modelViewMatrix*vec4(position,1.0);
  vView=normalize(-mv.xyz); gl_Position=projectionMatrix*mv;
}`;
export const earthOpticsGLSL = `
varying vec3 vWorldNormal, vWorldView;
uniform sampler2D uCloudMap;
uniform bool uHasClouds;
// A colour classifier of this specific BMNG fill, NOT geographic water data.
float oceanWeight(vec3 c){
  float blue=(c.b-max(c.r,c.g))/max(c.b,.0001);
  return smoothstep(.22,.48,blue)*(1.-smoothstep(.018,.09,max(c.r,max(c.g,c.b))));
}
float waterFresnel(float mu){ return ${WATER_F0}+(1.-${WATER_F0})*pow(1.-clamp(mu,0.,1.),5.); }
vec3 earthSurface(vec3 albedo, vec2 uv){
  vec3 N=normalize(vWorldNormal), V=normalize(vWorldView), L=normalize(uSun);
  float nl=dot(N,L), nv=max(.001,dot(N,V));
  float day=smoothstep(-.07,.13,nl);
  float diffuse=max(0.,nl)*day;
  // A camera-side soft fill for teaching, rather than a uniform blue floor.
  float fill=uInspectionLight ? .16+.32*pow(nv,.8) : .012;
  float irradiance=fill+.85*diffuse;
  float water=oceanWeight(albedo);
  // Multiplicative exposure retains texture variation; never clamp RGB to blue.
  vec3 base=albedo*mix(1.,3.,water);
  float shadow=uHasClouds ? texture2D(uCloudMap,uv+vec2(L.x,L.y)*.004).r : 0.;
  vec3 result=base*irradiance*(1.-shadow*.22*day);
  float fresnel=waterFresnel(nv);
  // Broad rough-water sun glint; no arbitrary white spot attached to the map.
  vec3 H=normalize(L+V);
  float glint=pow(max(0.,dot(N,H)),90.)*day*max(0.,nl);
  result+=water*(vec3(.006,.026,.065)*(fill+diffuse)*(1.+fresnel*5.)
    +vec3(1.,.94,.83)*glint*(.28+fresnel)*(.65+.35*(1.-shadow)));
  // Low-altitude aerial haze grows with the viewing path and sun illumination.
  float haze=pow(1.-nv,3.)*(.08+.16*day);
  result=mix(result,vec3(.055,.15,.30)*(.18+.82*day),haze);
  return result;
}`;
