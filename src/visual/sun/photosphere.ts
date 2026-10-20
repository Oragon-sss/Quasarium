import { noiseGLSL } from '@visual/shaders/noise';

export const SOLAR_MODEL = 'photosphere-v1';
export const SOLAR_DISCLOSURE =
  'Процедурная учебная модель фотосферы: грануляция и пятна, не фотография и не текущая активность. Тёплый цвет и размеры деталей художественные. Корона и протуберанцы показаны вместе с диском с условно повышенной видимостью; это не единая реальная экспозиция.';
export const SOLAR_REFERENCES = {
  granulation: 'https://nso.edu/press-release/new-images-released-by-nsfs-inouye-solar-telescope/',
  layers: 'https://science.nasa.gov/sun/facts/',
};

/** Linear limb darkening, a visual approximation rather than a fitted solar spectrum. */
export function solarLimb(mu: number, strength = 0.5) {
  return 1 - strength * (1 - Math.max(0, Math.min(1, mu)));
}

export const photosphereFragment = `
uniform float uTime, uScale, uActivity, uLimb;
varying vec3 vPosition, vNormal, vView;
${noiseGLSL}
// Nearest-cell gaps give bright granular interiors with narrow dark lanes.
// 3D object coordinates have neither a UV seam nor a polar singularity.
float granules(vec3 p) {
  vec3 cell=floor(p), f=fract(p);
  float first=8., second=8.;
  for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) {
    vec3 o=vec3(float(x),float(y),float(z)), c=cell+o;
    vec3 jitter=vec3(hash3(c),hash3(c+17.3),hash3(c+41.7));
    vec3 delta=o+.15+.7*jitter-f;
    float d=dot(delta,delta);
    second=min(second,max(first,d)); first=min(first,d);
  }
  float gap=sqrt(second)-sqrt(first);
  float aa=max(.012,fwidth(gap)*.65);
  return smoothstep(.0-aa,.25+aa,gap);
}
float sunspot(vec3 n, vec3 centre, float size) {
  float d=length(n-centre)/size;
  float irregular=noise3(n*90.);
  float penumbra=1.-smoothstep(.65,1.25,d+.1*irregular);
  float umbra=1.-smoothstep(.32,.57,d+.06*irregular);
  return .35*penumbra+.58*umbra;
}
void main() {
  vec3 n=normalize(vPosition);
  vec3 p=n*uScale+vec3(0.,uTime*.12,0.);
  float resolved=1.-smoothstep(.35,.95,length(fwidth(p)));
  p+=.22*vec3(noise3(p*.8),noise3(p*.8+17.),noise3(p*.8+39.));
  float cells=mix(.72,granules(p),resolved);
  float fine=noise3(p*2.4);
  float field=noise3(n*13.+vec3(uTime*.02));
  float spots=sunspot(n,normalize(vec3(.35,.19,.92)),.052)
    +sunspot(n,normalize(vec3(.43,.16,.89)),.027)
    +sunspot(n,normalize(vec3(-.68,-.22,.70)),.036)
    +sunspot(n,normalize(vec3(.20,-.28,-.94)),.042);
  vec3 color=mix(vec3(.46,.12,.018),vec3(1.45,.65,.13),.18+.82*cells);
  color*=.91+.12*field+.07*fine*resolved;
  color*=1.-clamp(spots*uActivity/0.65,0.,.94);
  float mu=max(0.,dot(normalize(vNormal),normalize(vView)));
  color*=1.-uLimb*(1.-mu);
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
