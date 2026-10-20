import { useEffect, useMemo } from 'react';
import { AdditiveBlending, BackSide, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import { noiseGLSL, sphereVertex } from '@visual/shaders/noise';

// Decorative magnetic-loop shapes, anchored to the rotating Sun, not a billboard
// or a reconstruction of the historical map's magnetic field.
export function prominencePoints(radius: number, longitude: number, latitude: number, strand = 0) {
  const n = new Vector3(
    Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude),
    Math.cos(latitude) * Math.cos(longitude),
  );
  const tangent = new Vector3().crossVectors(n, new Vector3(0, 1, 0)).normalize();
  return Array.from({ length: 41 }, (_, i) => {
    const a = (Math.PI * i) / 40;
    return n
      .clone()
      .multiplyScalar(radius * (0.985 + (0.16 + strand * 0.012) * Math.sin(a)))
      .addScaledVector(tangent, radius * (0.12 + strand * 0.008) * Math.cos(a))
      .addScaledVector(new Vector3(0, 1, 0), radius * strand * 0.003 * Math.sin(a * 2));
  });
}
const loopVertex = `
varying vec2 vUv;
varying vec3 vNormal,vView;
varying float vImpact;
uniform float uRadius;
void main() {
  vUv=uv;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  vec3 centre=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz;
  vImpact=length(cross(centre,normalize(mv.xyz)))/uRadius;
  vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz);
  gl_Position=projectionMatrix*mv;
}`;
const loopFragment = `
uniform float uTime;
varying vec2 vUv;
varying vec3 vNormal,vView;
varying float vImpact;
${noiseGLSL}
void main(){
  // Visible-light prominences are not bright stickers against the photosphere.
  // Hide strands projected onto the much brighter disc, at every camera angle.
  if(vImpact<1.002) discard;
  float fine=.72+.28*noise3(vec3(vUv.x*17.,vUv.y*3.,uTime*.08));
  float core=abs(dot(normalize(vNormal),normalize(vView)));
  // Continuous strands, not a high-frequency dashed/beaded ring.
  gl_FragColor=vec4(mix(vec3(1.,.13,.025),vec3(1.,.48,.12),core),(.32+.35*core)*fine);
  #include <colorspace_fragment>
}`;
const coronaFragment = `
varying vec3 vNormal,vView,vPosition;
${noiseGLSL}
void main(){
  float facing=abs(dot(normalize(vNormal),normalize(vView)));
  float impact=1.30*sqrt(max(0.,1.-facing*facing));
  float height=max(0.,impact-1.);
  vec3 direction=normalize(vPosition);
  float streamer=.55+.45*noise3(direction*11.);
  float fine=.83+.17*noise3(direction*65.);
  float fade=1.-smoothstep(.16,.30,height);
  float alpha=.26*exp(-height*19.)*streamer*fine*fade;
  gl_FragColor=vec4(vec3(1.,.56,.24),alpha);
  #include <colorspace_fragment>
}`;
export function SolarActivity({
  radius,
  low,
  time,
}: {
  radius: number;
  low: boolean;
  time: { uTime: { value: number } };
}) {
  const loopUniforms = useMemo(() => ({ uTime: time.uTime, uRadius: { value: radius } }), [time, radius]);
  const loops = useMemo(
    () =>
      [
        [0.95, 0.22],
        [-1.15, -0.3],
        [2.6, 0.15],
      ]
        .slice(0, low ? 2 : 3)
        .flatMap(([longitude, latitude]) =>
          Array.from(
            { length: low ? 2 : 3 },
            (_, strand) =>
              new TubeGeometry(
                new CatmullRomCurve3(prominencePoints(radius, longitude!, latitude!, strand)),
                low ? 24 : 40,
                radius * 0.0025,
                5,
                false,
              ),
          ),
        ),
    [radius, low],
  );
  useEffect(() => () => loops.forEach((geometry) => geometry.dispose()), [loops]);
  return (
    <>
      <mesh raycast={() => null}>
        <sphereGeometry args={[radius * 1.3, low ? 40 : 64, low ? 32 : 48]} />
        <shaderMaterial
          vertexShader={sphereVertex}
          fragmentShader={coronaFragment}
          side={BackSide}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
      {loops.map((geometry, index) => (
        <mesh key={index} geometry={geometry} raycast={() => null}>
          <shaderMaterial
            vertexShader={loopVertex}
            fragmentShader={loopFragment}
            uniforms={loopUniforms}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
      ))}
    </>
  );
}
