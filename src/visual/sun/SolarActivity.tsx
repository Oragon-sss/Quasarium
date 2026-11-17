import { useMemo } from 'react';
import { AdditiveBlending, BackSide, Vector3 } from 'three';
import { noiseGLSL } from '@visual/shaders/noise';

/**
 * Prominence sites, latitude/longitude in degrees on the rotating Sun. They
 * belong to the active belts; a site shows up only while it is near the limb,
 * as real prominences do. Artistic placement, not a dated observation.
 */
export const PROMINENCE_SITES_DEG: ReadonlyArray<readonly [number, number]> = [
  [22, 95],
  [-15, -120],
  [30, 200],
  [-25, 20],
];

/** Unit vector of a latitude/longitude on the Sun, same convention as the photosphere. */
export function sunDirection(latitudeDeg: number, longitudeDeg: number) {
  const la = (latitudeDeg * Math.PI) / 180;
  const lo = (longitudeDeg * Math.PI) / 180;
  return new Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
}

/** Highest prominence top in solar radii; real ones reach roughly a tenth of R☉ and more. */
export const PROMINENCE_MAX_HEIGHT = 0.15;

// Object-space camera and ray, so the corona is anchored to the rotating Sun
// and its brightness depends on the true impact parameter, not on a facing
// approximation.
const haloVertex = `
varying vec3 vRay, vCamera;
void main(){
  vCamera=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
  vRay=position-vCamera;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

export const haloFragment = `
uniform float uRadius, uStrength, uTime;
uniform vec3 uSites[${PROMINENCE_SITES_DEG.length}];
varying vec3 vRay, vCamera;
${noiseGLSL}
// Flame-like clouds of H-alpha gas just above the limb, anchored to the Sun.
float prominences(vec3 pa, float h){
  if(h>${PROMINENCE_MAX_HEIGHT.toFixed(2)}) return 0.;
  float total=0.;
  for(int i=0;i<${PROMINENCE_SITES_DEG.length};i++){
    float near=dot(pa,uSites[i]);
    if(near<.94) continue;
    float site=float(i)*7.3;
    // Fine along the limb, slow with height: rising threads, not puffs.
    float threads=.6*noise3(pa*70.+vec3(site,h*5.-uTime*12.,0.))+.4*noise3(pa*150.+vec3(0.,h*12.+site,0.));
    float top=${PROMINENCE_MAX_HEIGHT.toFixed(2)}*(.25+.75*noise3(pa*9.+site));
    float body=exp(-h/(top*.5))*(1.-smoothstep(top*.6,top,h));
    total+=smoothstep(.94,.985,near)*body*smoothstep(.45,.75,threads);
  }
  return total;
}
void main(){
  vec3 ray=normalize(vRay);
  vec3 closest=vCamera+ray*max(0.,-dot(vCamera,ray));
  float b=length(closest)/uRadius;
  // Rays that meet the photosphere belong to the disc, whatever the depth buffer says.
  if(b<.995) discard;
  float h=max(0.,b-1.);
  vec3 pa=closest/max(length(closest),1e-5);
  // Radial streamers, longer near the equator as around solar minimum.
  float equator=1.-abs(pa.y);
  float rays=.55*noise3(pa*5.)+.3*noise3(pa*13.)+.15*noise3(pa*31.);
  float streamer=mix(.35,1.5,rays)*mix(.5,1.3,equator*equator);
  float corona=exp(-h*8.)*streamer*.3;
  // Scattered light around a bright disc: warm core, faint magenta edge. A small
  // distant Sun keeps a wider glow, so it still reads as the light source.
  float pixel=fwidth(b);
  float glow=.2*exp(-h*12.)+mix(.1,.24,smoothstep(.008,.05,pixel))*exp(-h*2.6);
  // Chromosphere: a thin red H-alpha rim, kept thin at every distance.
  float aa=max(.01,pixel*1.5);
  float rim=(1.-smoothstep(0.,aa,h))*min(1.,.012/aa)*.35;
  float fade=1.-smoothstep(.9,1.5,h);
  vec3 warm=mix(vec3(1.,.5,.18),vec3(.7,.18,.45),smoothstep(.15,1.2,h));
  float gas=prominences(pa,h);
  vec3 colour=(vec3(1.,.74,.45)*corona+warm*glow)*fade
    +vec3(1.,.18,.22)*rim
    +mix(vec3(1.,.14,.2),vec3(1.,.4,.36),clamp(gas-.6,0.,1.))*min(gas,1.)*.8;
  colour*=uStrength;
  float alpha=max(colour.r,max(colour.g,colour.b));
  gl_FragColor=vec4(colour/max(alpha,1e-4),alpha);
  #include <colorspace_fragment>
}`;

/**
 * Corona, glow, chromosphere rim and prominences in one depth-tested back
 * shell (no billboard, no postprocessing). It rotates with the Sun group.
 */
export function SolarActivity({
  radius,
  low,
  time,
}: {
  radius: number;
  low: boolean;
  time: { uTime: { value: number } };
}) {
  const uniforms = useMemo(
    () => ({
      uTime: time.uTime,
      uRadius: { value: radius },
      uStrength: { value: low ? 0.75 : 1 },
      uSites: { value: PROMINENCE_SITES_DEG.map(([lat, lon]) => sunDirection(lat, lon)) },
    }),
    [time, radius, low],
  );
  return (
    <mesh raycast={() => null}>
      <sphereGeometry args={[radius * 2.6, low ? 40 : 64, low ? 24 : 40]} />
      <shaderMaterial
        vertexShader={haloVertex}
        fragmentShader={haloFragment}
        uniforms={uniforms}
        side={BackSide}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}
