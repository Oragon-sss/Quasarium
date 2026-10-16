/** Artistic treatment of sourced maps, not a new scientific surface product. */
export const ILLUSTRATED_DISCLOSURE =
  'Пробный иллюстративный вид: цвета и освещение художественные; облака Земли условные, не текущая погода. Очертания и детали берутся из исходной карты, но обработка не предназначена для измерений. Сравните с режимом «Исходная карта».';

export function supportsIllustration(id: string): boolean {
  return id === 'earth' || id === 'moon';
}

export const illustratedGLSL = `
vec3 illustratedSurface(vec3 source, vec3 p) {
  if(uEarth) {
    // The Blue Marble ocean is a dark, conditional fill. This soft classifier
    // keeps the source UV/coast geometry instead of inventing new continents.
    float feature=max(source.r,source.g)-source.b*.8;
    float land=smoothstep(.003,.014,feature);
    float dry=smoothstep(.025,.20,source.r-source.g*.65);
    float snow=smoothstep(.32,.68,min(source.r,min(source.g,source.b)));
    float variation=noise3(p*4.0);
    vec3 water=mix(vec3(.004,.105,.48),vec3(.008,.28,.82),variation*.65+.2);
    vec3 green=mix(vec3(.028,.32,.055),vec3(.22,.56,.075),smoothstep(.015,.25,source.g));
    vec3 ground=mix(green,vec3(.88,.60,.22),dry);
    ground=mix(ground,vec3(.91,.97,1.0),snow);
    vec3 color=mix(water,ground,land);
    float coast=1.0-smoothstep(.001,.004+fwidth(feature)*1.2,abs(feature-.008));
    color=mix(color,vec3(.40,.65,.10),coast*.60*(1.0-snow));
    // Fixed object-space decorative cloud ribbons; no weather/ephemeris claim.
    float turn=noise3(p*2.2)*2.0+p.y*1.6;
    vec3 q=vec3(cos(turn)*p.x-sin(turn)*p.z,p.y,sin(turn)*p.x+cos(turn)*p.z)*vec3(10.0,21.0,10.0);
    float cloud=noise3(q)*.58+noise3(q*2.03)*.28+noise3(q*4.07)*.14;
    float ribbons=smoothstep(.54,.74,cloud)*.78;
    return mix(color,vec3(.96,.98,1.0),ribbons);
  }
  float value=dot(source,vec3(.2126,.7152,.0722));
  float broad=smoothstep(.045,.58,value);
  // A restrained neutral stone palette: existing lunar maria/craters remain.
  return mix(vec3(.13,.135,.145),vec3(.64,.62,.58),broad);
}
`;
