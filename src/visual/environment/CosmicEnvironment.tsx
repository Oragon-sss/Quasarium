import { useMemo } from 'react';
import { noiseGLSL } from '@visual/shaders/noise';

const vertex = `varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.999,1.0);}`;
const fragment = `
varying vec2 vUv;
${noiseGLSL}
float stars(vec2 uv,float scale) {
  vec2 cell=floor(uv*scale), f=fract(uv*scale)-.5;
  float seed=hash3(vec3(cell,scale));
  vec2 offset=vec2(hash3(vec3(cell,1)),hash3(vec3(cell,2)))-.5;
  float d=length(f-offset*.65);
  return exp(-d*d*2600.0)*step(.974,seed)*(.3+seed);
}
void main(){
  vec2 p=vUv;
  float cloud=fbm(vec3(p*5.0,2.3));
  float diagonal=exp(-pow((p.y-p.x*.53-.12)*3.9,2.0));
  float patches=smoothstep(.3,.72,cloud);
  float dust=diagonal*patches;
  vec3 color=vec3(.002,.001,.006)+vec3(.035,.006,.065)*dust;
  color+=vec3(.018,.002,.021)*pow(dust,2.0);
  color+=vec3(.024,.006,.001)*exp(-length(p-vec2(-.1,.05))*4.0);
  float s=stars(p,105.0)+stars(p,185.0)*.6+stars(p,65.0)*.6;
  color+=vec3(.68,.65,.8)*s;
  gl_FragColor=vec4(color,1);
  #include <colorspace_fragment>
}`;

/** A distant artistic environment; it never moves the scientific bodies. */
export function CosmicEnvironment() {
  const uniforms = useMemo(() => ({}), []);
  return (
    <mesh frustumCulled={false} renderOrder={-100} raycast={() => null}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={fragment}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
