import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, SphereGeometry } from 'three';

/**
 * Ray-traced illustration of a non-rotating (Schwarzschild) black hole for the
 * Sagittarius A* lab (ADR-0011). Units: one scene unit = one Schwarzschild
 * radius r_s; the black hole sits at the origin, its disk in the x–z plane.
 *
 * For every pixel a light ray is traced backwards from the camera. Its bending
 * uses the standard photon-orbit acceleration a = −(3/2)·h²·r⃗/|r|⁵ (r_s = 1),
 * which reproduces the shadow, the photon ring and the lensed image of the far
 * side of the disk. The disk is a teaching model: inner edge at the innermost
 * stable orbit (3 r_s), thin-disk temperature profile, Doppler beaming and
 * gravitational redshift; colours follow the atlas palette, not real spectra.
 */
const vertex = `
varying vec3 vWorld;
void main(){
  vec4 world=modelMatrix*vec4(position,1.0);
  vWorld=world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;

const fragment = `
uniform float uTime;
uniform int uSteps;
uniform bool uDisk;
uniform float uDiskInner, uDiskOuter;
varying vec3 vWorld;

float hash(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){
  vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}

// Background sky for rays that escape: round stars and a faint galactic band.
vec3 sky(vec3 d){
  vec3 q=d*180.0;
  vec3 cell=floor(q);
  float h=hash(cell);
  vec3 centre=vec3(hash(cell+1.7),hash(cell+4.1),hash(cell+8.3))*0.6+0.2;
  float dist=length(fract(q)-centre);
  float star=step(0.985,h)*smoothstep(0.22,0.0,dist)*(0.4+1.6*pow(hash(cell+7.1),4.0));
  float band=exp(-pow(d.y*3.2+0.35*d.x,2.0))*0.05;
  vec3 tint=mix(vec3(0.72,0.66,1.0),vec3(1.0,0.86,0.66),hash(cell+3.3));
  return tint*star+vec3(0.22,0.10,0.34)*band;
}

// Temperature to colour along the atlas palette: deep red → orange → gold → white.
vec3 glow(float t){
  t=clamp(t,0.0,2.2);
  vec3 c=mix(vec3(0.45,0.05,0.02),vec3(1.0,0.36,0.06),smoothstep(0.0,0.45,t));
  c=mix(c,vec3(1.0,0.72,0.30),smoothstep(0.45,0.95,t));
  c=mix(c,vec3(1.0,0.95,0.86),smoothstep(0.95,1.8,t));
  return c;
}

void main(){
  vec3 pos=cameraPosition;
  vec3 vel=normalize(vWorld-cameraPosition);
  vec3 h=cross(pos,vel);
  float h2=dot(h,h);
  vec3 color=vec3(0.0);
  float alpha=0.0;
  bool captured=false;
  for(int i=0;i<600;i++){
    if(i>=uSteps) break;
    float r=length(pos);
    float dt=clamp(0.045*r*r,0.025,1.6);
    vec3 prev=pos;
    // Velocity Verlet keeps the photon orbit stable near the photon sphere.
    vec3 acc=-1.5*h2*pos/pow(r,5.0);
    pos+=vel*dt+0.5*acc*dt*dt;
    vec3 acc2=-1.5*h2*pos/pow(length(pos),5.0);
    vel+=0.5*(acc+acc2)*dt;
    if(length(pos)<1.0){ captured=true; break; }
    if(uDisk && prev.y*pos.y<0.0){
      vec3 hit=mix(prev,pos,prev.y/(prev.y-pos.y));
      float rr=length(hit.xz);
      if(rr>uDiskInner && rr<uDiskOuter){
        // Thin-disk temperature with the zero-torque inner edge.
        float temp=pow(max(1e-4,(1.0-sqrt(uDiskInner/rr))/(rr*rr*rr)),0.25)*pow(uDiskInner,0.75)*1.6;
        // Circular orbit speed for a static observer (r_s = 1, M = 1/2).
        float v=sqrt(0.5/(rr-1.0));
        vec3 vdir=normalize(vec3(-hit.z,0.0,hit.x));
        vec3 toCamera=-normalize(vel);
        float gamma=1.0/sqrt(1.0-v*v);
        float doppler=1.0/(gamma*(1.0-v*dot(vdir,toCamera)));
        float g=doppler*sqrt(1.0-1.0/rr);
        // Swirling gas: Keplerian rotation of a turbulence pattern.
        float phi=atan(hit.z,hit.x)-uTime*0.6*pow(rr,-1.5)*4.0;
        float gas=0.55+0.45*noise(vec3(cos(phi)*rr*1.3,sin(phi)*rr*1.3,rr*0.8));
        float edge=smoothstep(uDiskInner,uDiskInner+0.6,rr)*(1.0-smoothstep(uDiskOuter-3.0,uDiskOuter,rr));
        // Hot, dense inner disk; thinner and dimmer gas farther out.
        float outer=(rr-uDiskInner)/(uDiskOuter-uDiskInner);
        vec3 emit=glow(temp*g)*pow(g,3.0)*gas*(0.12+1.05*temp);
        float a=clamp(edge*gas*mix(0.95,0.16,outer),0.0,1.0);
        color+=(1.0-alpha)*emit*a;
        alpha+=(1.0-alpha)*a;
        if(alpha>0.985) break;
      }
    }
    if(r>60.0 && dot(pos,vel)>0.0) break;
  }
  if(!captured) color+=(1.0-alpha)*sky(normalize(vel));
  gl_FragColor=vec4(color,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface BlackHoleProps {
  /** Ray-march step budget; lower on phones. */
  steps?: number;
  disk?: boolean;
  /** Disk edges in Schwarzschild radii; 3 r_s is the innermost stable orbit. */
  diskInner?: number;
  diskOuter?: number;
  animate?: boolean;
}

/** A huge inside-out sphere: the camera sits inside, every pixel is ray-traced. */
export function BlackHole({
  steps = 320,
  disk = true,
  diskInner = 3,
  diskOuter = 14,
  animate = true,
}: BlackHoleProps) {
  const geometry = useMemo(() => new SphereGeometry(500, 32, 16), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSteps: { value: steps },
      uDisk: { value: disk },
      uDiskInner: { value: diskInner },
      uDiskOuter: { value: diskOuter },
    }),
    // Uniform objects stay stable; values are updated below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  uniforms.uSteps.value = steps;
  uniforms.uDisk.value = disk;
  uniforms.uDiskInner.value = diskInner;
  uniforms.uDiskOuter.value = diskOuter;
  useFrame((_, delta) => {
    if (animate) uniforms.uTime.value += Math.min(delta, 0.1);
  });
  return (
    <mesh
      geometry={geometry}
      frustumCulled={false}
      raycast={() => undefined}
      userData={{ blackHole: 'schwarzschild' }}
    >
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        side={BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
