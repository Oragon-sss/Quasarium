import { noiseGLSL } from '@visual/shaders/noise';

export const SOLAR_MODEL = 'photosphere-v2';
export const SOLAR_DISCLOSURE =
  'Процедурная учебная модель фотосферы: грануляция, пятна и факелы, не фотография и не текущая активность. Потемнение к краю рассчитано по измеренному закону для видимого света; оттенок и размеры гранул художественные. Корона, свечение и протуберанцы показаны вместе с диском с условно повышенной видимостью; это не единая реальная экспозиция.';
export const SOLAR_REFERENCES = {
  granulation: 'https://nso.edu/press-release/new-images-released-by-nsfs-inouye-solar-telescope/',
  layers: 'https://science.nasa.gov/sun/facts/',
  limb: 'https://ui.adsabs.harvard.edu/abs/1998A&A...333..338H',
};

/**
 * Exponent of the solar limb-darkening power law I(μ)/I(1) = μ^α(λ) from
 * Hestroffer & Magnan (1998, A&A 333, 338): α ≈ −0.023 + 0.292/λ, λ in μm,
 * fitted to Pierce & Slaughter / Neckel & Labs profiles for 416–1099 nm.
 */
export function limbExponent(wavelengthUm: number) {
  return -0.023 + 0.292 / wavelengthUm;
}

/** Representative wavelengths of the display channels, μm (red, green, blue). */
export const SOLAR_CHANNEL_WAVELENGTHS_UM = [0.65, 0.55, 0.45] as const;
export const SOLAR_LIMB_EXPONENTS = SOLAR_CHANNEL_WAVELENGTHS_UM.map(limbExponent) as [
  number,
  number,
  number,
];

/** Relative intensity at μ = cos(angle from disc centre) for one wavelength. */
export function solarLimb(mu: number, wavelengthUm = 0.55) {
  return Math.pow(Math.max(0, Math.min(1, mu)), limbExponent(wavelengthUm));
}

/**
 * Active regions of the model Sun: latitude/longitude in degrees, size in
 * fractions of the radius. Real spots keep to the ±5–35° belts; the leader
 * spot of a group is the larger one. Artistic placement, not a dated map.
 */
const SPOTS: ReadonlyArray<readonly [number, number, number, number]> = [
  // Group A, northern belt: leader, follower, pores.
  [14, 22, 0.046, 1],
  [15.5, 12.5, 0.03, 2],
  [12.5, 17, 0.009, 3],
  [16.8, 9, 0.008, 4],
  // Group B, southern belt.
  [-17, -38, 0.036, 5],
  [-18.5, -46, 0.022, 6],
  [-16, -42.5, 0.008, 7],
  // Group C: a lone round spot.
  [23, 148, 0.04, 8],
  // Group D: a small pair.
  [-9, 212, 0.024, 9],
  [-10, 205, 0.016, 10],
];
const ACTIVE_REGIONS: ReadonlyArray<readonly [number, number, number]> = [
  [14.5, 16, 0.2],
  [-17.5, -42, 0.16],
  [23, 148, 0.13],
  [-9.5, 208, 0.12],
  // Spotless plage: faculae without spots, seen only near the limb.
  [27, 75, 0.12],
  [-24, 110, 0.1],
];
const glslFloat = (n: number) => (Number.isInteger(n) ? `${n}.` : String(n));
/** Unit vector of a latitude/longitude, baked into the shader as a constant. */
const glslDirection = (latDeg: number, lonDeg: number) => {
  const la = (latDeg * Math.PI) / 180;
  const lo = (lonDeg * Math.PI) / 180;
  const v = [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
  return `vec3(${v.map((x) => x.toFixed(5)).join(',')})`;
};
const spotTable = SPOTS.map(
  ([lat, lon, size]) => `vec4(${glslDirection(lat, lon).slice(5, -1)},${glslFloat(size)})`,
).join(',');
const regionTerms = ACTIVE_REGIONS.map(
  ([lat, lon, size]) => `region(n,${glslDirection(lat, lon)},${glslFloat(size)})`,
).join('+');

export const photosphereFragment = `
uniform float uTime, uScale, uActivity, uDetail;
uniform vec3 uLimbAlpha;
varying vec3 vPosition, vNormal, vView;
${noiseGLSL}
// The approved preset stores 0.65 as full model activity.
#define ACTIVITY clamp(uActivity/.65,0.,1.)
// Granules: nearest-cell interiors with their own brightness, dark lanes of
// uneven width. 3D object coordinates have neither a UV seam nor a polar
// singularity.
vec3 granules(vec3 p, float width, float aa) {
  vec3 cell=floor(p), f=fract(p), nearest=cell;
  float first=8., second=8.;
  for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) {
    vec3 o=vec3(float(x),float(y),float(z)), c=cell+o;
    vec3 delta=o+.12+.76*vec3(hash3(c),hash3(c+17.3),hash3(c+41.7))-f;
    float d=dot(delta,delta);
    if(d<first){ second=first; first=d; nearest=c; }
    else second=min(second,d);
  }
  float gap=sqrt(second)-sqrt(first);
  float lane=smoothstep(-aa,width+aa,gap);
  // Hot rising centre, cooler sinking edge: brightness falls away from the
  // cell centre, which rounds the polygons into granules.
  float dome=1.-smoothstep(.05,.75,sqrt(first));
  return vec3((.42+.58*lane)*(.72+.42*dome), hash3(nearest+5.1), lane);
}
// Sunspot brightness: dark cool umbra, radial penumbral filaments, ragged outline.
vec3 sunspot(vec3 n, vec3 centre, float size, float seed, float px) {
  vec3 east=normalize(cross(vec3(0.,1.,0.),centre));
  vec2 q=vec2(dot(n,east),dot(n,cross(centre,east)))/size;
  q.x*=.86;
  float d=length(q);
  vec2 dir=q/max(d,1e-4);
  float rim=(noise3(vec3(dir*2.4,seed))-.5)*.36;
  float threads=noise3(vec3(dir*17.,d*1.8+seed));
  float aa=max(.03,px/size*1.5);
  float penumbra=1.-smoothstep(.95-aa,1.12+aa,d+rim);
  float umbra=1.-smoothstep(.4-aa,.5+aa,d+rim*.55);
  vec3 pen=mix(vec3(.5,.42,.36),vec3(.86,.8,.74),threads);
  vec3 b=mix(vec3(1.),pen,penumbra*ACTIVITY);
  vec3 core=vec3(.2,.13,.09)*(.85+.3*threads);
  return mix(b,core,umbra*ACTIVITY);
}
// Spots never overlap, so only the nearest one (in units of its own size) is
// shaded: one detailed evaluation per pixel instead of one per spot.
const vec4 SPOTS[${SPOTS.length}]=vec4[${SPOTS.length}](${spotTable});
vec3 spots(vec3 n, float px) {
  float best=1e3; int nearest=0;
  for(int i=0;i<${SPOTS.length};i++){
    float d=length(n-SPOTS[i].xyz)/SPOTS[i].w;
    if(d<best){ best=d; nearest=i; }
  }
  if(best>1.7) return vec3(1.);
  return sunspot(n,SPOTS[nearest].xyz,SPOTS[nearest].w,float(nearest)+1.,px);
}
// Smooth bump around an active region; a cheap stand-in for a Gaussian.
float region(vec3 n, vec3 centre, float size) {
  vec3 d=n-centre;
  float t=max(0.,1.-.5*dot(d,d)/(size*size));
  return t*t*t*t;
}
void main() {
  vec3 n=normalize(vPosition);
  vec3 p=n*uScale;
  float mu=clamp(dot(normalize(vNormal),normalize(vView)),0.,1.);
  // Screen-space derivatives stay outside branches, where they are defined.
  float cellPx=length(fwidth(p));
  float px=length(fwidth(n));
  float resolved=1.-smoothstep(.22,.7,cellPx);
  float granule=1.;
  // Sub-pixel granules average out: skip the cell search entirely.
  if(resolved>.01) {
    // A slowly evolving warp changes granule shapes instead of scrolling them.
    vec3 w=p*1.2+vec3(uTime*8.);
    vec3 warp=vec3(noise3(w),noise3(w+17.),noise3(w+39.));
    vec3 q=p+.42*warp;
    vec3 g=granules(q,.07+.1*warp.x,max(.012,cellPx*.5));
    // Granule contrast fades towards the limb, where they are seen edge-on.
    float contrast=mix(.35,1.,mu)*resolved;
    float cell=g.x*(.84+.32*g.y);
    // Fine texture and magnetic bright points in the lanes; skipped on weak devices.
    if(uDetail>.5) {
      cell*=.94+.12*noise3(q*3.1);
      if(g.z<.98) cell+=.45*smoothstep(.8,.94,noise3(q*4.3))*(1.-g.z);
    }
    granule=mix(1.,cell/.88,contrast);
  }
  // Mesogranular pattern: broad, weak brightness changes.
  if(uDetail>.5) granule*=.97+.06*noise3(n*uScale*.22);
  // Cooler gas is darker and redder, hotter gas brighter and whiter
  // (first-order form of granule^(0.75, 1.2, 1.8) around 1).
  vec3 c=max(vec3(0.),1.+vec3(.75,1.2,1.8)*(granule-1.));
  c*=spots(n,px);
  // Faculae: bright magnetic network around active regions, visible near the limb.
  float limbView=(1.-mu)*sqrt(1.-mu);
  if(limbView>.01) {
    float plage=${regionTerms};
    float network=uDetail>.5 ? smoothstep(.5,.85,noise3(n*58.)) : .45;
    c*=1.+ACTIVITY*limbView*(.55*plage*network+.1*network);
  }
  // Wavelength-dependent limb darkening: the edge becomes dimmer and redder.
  c*=pow(vec3(max(mu,1e-3)),uLimbAlpha);
  // Near-linear response with a soft shoulder: the measured limb profile stays
  // visible and the hue stays golden instead of ACES-white.
  vec3 v=c*vec3(1.,.57,.125);
  // Above 0.8 the curve bends smoothly (same value and slope) towards 1.
  v=mix(v,1.-.04/max(v-.6,.2),step(.8,v));
  gl_FragColor=vec4(v,1.);
  #include <colorspace_fragment>
}`;
