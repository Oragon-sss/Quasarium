import { objectRegistry } from '@core/engine/ObjectRegistry';
import { hasActiveMap } from './surfaceMaps';

export { hasActiveMap };

/**
 * How a body without an active observed map is drawn.
 *
 * Every style is a disclosed procedural model: colours are chosen from
 * published imagery of the body (or its class), while craters, bands and
 * streaks are generated noise, never observed geography.
 */
export type ProceduralStyle = 'rocky' | 'icy' | 'gas' | 'iceGiant' | 'venus' | 'haze';

const STYLE_CODE: Record<ProceduralStyle, number> = {
  rocky: 1,
  icy: 2,
  gas: 3,
  iceGiant: 4,
  venus: 5,
  haze: 6,
};

interface StyleSpec {
  style: ProceduralStyle;
  /** Light and dark tone of the model. */
  colors: [string, string];
}

const SPECS: Record<string, StyleSpec> = {
  // Planets without a visible-light global map.
  venus: { style: 'venus', colors: ['#eadbb0', '#c7a465'] },
  uranus: { style: 'iceGiant', colors: ['#c4ecee', '#93cdd4'] },
  neptune: { style: 'iceGiant', colors: ['#5a83e6', '#28409e'] },
  // Fallback tones for mapped bodies if their map fails to load.
  mercury: { style: 'rocky', colors: ['#a19a92', '#5f5953'] },
  mars: { style: 'rocky', colors: ['#c47a52', '#6d3a26'] },
  jupiter: { style: 'gas', colors: ['#e3cfae', '#9a6b48'] },
  saturn: { style: 'gas', colors: ['#e6d3a6', '#a88b5c'] },
  moon: { style: 'rocky', colors: ['#bdbcb8', '#6f6e6b'] },
  io: { style: 'rocky', colors: ['#e3d27c', '#9a6a3c'] },
  europa: { style: 'icy', colors: ['#ebe2cf', '#a8906f'] },
  ganymede: { style: 'rocky', colors: ['#b4aa9c', '#6b6157'] },
  callisto: { style: 'rocky', colors: ['#8f8577', '#4c443b'] },
  enceladus: { style: 'icy', colors: ['#f4f6f7', '#cdd5da'] },
  tethys: { style: 'icy', colors: ['#e9e8e4', '#b3b0aa'] },
  dione: { style: 'icy', colors: ['#e2e1dd', '#a3a19c'] },
  rhea: { style: 'icy', colors: ['#dcdad5', '#9c9993'] },
  iapetus: { style: 'icy', colors: ['#d8d3c8', '#3d342b'] },
  triton: { style: 'icy', colors: ['#e6dcd2', '#a99a8e'] },
  pluto: { style: 'icy', colors: ['#e8d8c2', '#9c6e4f'] },
  'pluto-iau-1': { style: 'icy', colors: ['#c9c6c1', '#7d756d'] },
  phobos: { style: 'rocky', colors: ['#8a7f74', '#4d453e'] },
  // Haze world: Titan's visible appearance is an orange photochemical smog.
  titan: { style: 'haze', colors: ['#e2b35f', '#a9772f'] },
  // Moons and dwarfs without maps: colours from mission/telescope imagery.
  deimos: { style: 'rocky', colors: ['#958a7e', '#5f564c'] },
  mimas: { style: 'icy', colors: ['#d6d5d1', '#8e8c87'] },
  hyperion: { style: 'rocky', colors: ['#c4b49c', '#6e6050'] },
  'saturn-iau-9': { style: 'rocky', colors: ['#6a655f', '#353230'] },
  miranda: { style: 'icy', colors: ['#c9c7c2', '#7c7a75'] },
  ariel: { style: 'icy', colors: ['#cfccc6', '#8a8781'] },
  umbriel: { style: 'rocky', colors: ['#7b7874', '#4a4846'] },
  titania: { style: 'icy', colors: ['#bfb7ad', '#7a7168'] },
  oberon: { style: 'rocky', colors: ['#a99c8f', '#5f554b'] },
  ceres: { style: 'rocky', colors: ['#8c8883', '#55524e'] },
  eris: { style: 'icy', colors: ['#f0efec', '#c9c7c2'] },
  haumea: { style: 'icy', colors: ['#ecebe8', '#bdbbb6'] },
  makemake: { style: 'icy', colors: ['#dcbea2', '#a3805f'] },
  vesta: { style: 'rocky', colors: ['#aaa196', '#635c54'] },
  eros: { style: 'rocky', colors: ['#a8957c', '#5f5242'] },
  bennu: { style: 'rocky', colors: ['#5c5955', '#2f2d2b'] },
  achilles: { style: 'rocky', colors: ['#776a5e', '#3f3730'] },
  priamus: { style: 'rocky', colors: ['#776a5e', '#3f3730'] },
  chiron: { style: 'rocky', colors: ['#7f7c75', '#46433f'] },
  chariklo: { style: 'rocky', colors: ['#6b625a', '#39332e'] },
};

const ICY_PARENTS = new Set(['saturn', 'uranus', 'neptune', 'pluto', 'eris', 'haumea', 'makemake']);

export function surfaceStyleOf(id: string): StyleSpec {
  const spec = SPECS[id];
  if (spec) return spec;
  const body = objectRegistry.get(id)?.body;
  if (body?.kind === 'dwarf_planet') return { style: 'icy', colors: ['#e2ddd5', '#a59d92'] };
  if (body?.kind === 'moon' && ICY_PARENTS.has(body.parentId ?? ''))
    return { style: 'icy', colors: ['#cfccc6', '#86827c'] };
  // Small irregular moons and asteroids: dark, cratered rock.
  return { style: 'rocky', colors: ['#8d877f', '#4f4b46'] };
}

export function styleCode(id: string): number {
  return STYLE_CODE[surfaceStyleOf(id).style];
}

export const PROCEDURAL_DISCLOSURE =
  'Поверхность нарисована программой: подходящей карты в видимом свете нет или она ещё не подключена. Цвет подобран по снимкам, а кратеры, полосы и пятна — условный узор, не настоящая география.';

/** Object-space procedural surfaces; `p` is the unit-sphere direction. */
export const proceduralGLSL = `
float craterField(vec3 p){
  vec3 i=floor(p), f=fract(p);
  float shade=0.0;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
    vec3 g=vec3(float(x),float(y),float(z));
    vec3 c=i+g;
    if(hash3(c+3.7)>.55) continue;
    vec3 o=vec3(hash3(c),hash3(c+19.1),hash3(c+47.3));
    float r=.16+.30*hash3(c+91.7);
    float d=length(g+o-f)/r;
    if(d<1.3) shade+= d<1.0 ? -.45*(1.0-d*d)+.5*smoothstep(.72,1.0,d) : .5*(1.0-smoothstep(1.0,1.3,d));
  }
  return shade;
}
vec3 proceduralSurface(float style, vec3 p, vec3 light, vec3 dark){
  if(style<1.5){ // rocky, cratered
    float h=fbm(p*5.0)*.65+fbm(p*21.0)*.35;
    float c=craterField(p*4.0)*.55+craterField(p*11.0+7.0)*.45;
    return mix(dark,light,clamp(smoothstep(.28,.78,h)+c*.28,0.0,1.0));
  }
  if(style<2.5){ // icy: bright, soft craters, faint fractures
    float h=fbm(p*4.0);
    float c=craterField(p*5.0+3.0)*.5;
    float crack=1.0-smoothstep(0.0,.035,abs(noise3(p*3.5)-.5));
    float t=clamp(smoothstep(.2,.85,h)+c*.18-crack*.22,0.0,1.0);
    return mix(dark,light,t);
  }
  if(style<3.5){ // gas giant: latitude bands with turbulence
    float warp=fbm(p*vec3(2.0,9.0,2.0))*2.4;
    float b=.5+.5*sin(p.y*26.0+warp);
    float fine=.5+.5*sin(p.y*70.0+warp*1.6);
    return mix(dark,light,clamp(b*.75+fine*.25,0.0,1.0));
  }
  if(style<4.5){ // ice giant: almost uniform, subtle bands and bright streaks
    float b=.5+.5*sin(p.y*16.0+fbm(p*vec3(1.5,6.0,1.5))*1.6);
    vec3 col=mix(light,dark,.35+.25*b);
    float streak=smoothstep(.70,.86,fbm(p*vec3(2.5,22.0,2.5)+5.0))*smoothstep(.15,.45,abs(p.y));
    col=mix(col,vec3(.93,.97,1.0),streak*.35);
    return mix(col,light,smoothstep(.75,.98,abs(p.y))*.35);
  }
  if(style<5.5){ // Venus: sulphuric cloud deck, soft V-shaped swirls
    float v=fbm(vec3(p.x*2.6+abs(p.y)*3.2,p.y*5.0,p.z*2.6+abs(p.y)*3.2));
    return mix(dark,light,smoothstep(.25,.75,v));
  }
  // Haze: smooth orange smog, slightly darker towards one hemisphere band.
  float hz=fbm(p*vec3(1.2,5.0,1.2));
  return mix(dark,light,.55+.3*smoothstep(.3,.7,hz)-.18*smoothstep(.4,.9,p.y));
}`;
