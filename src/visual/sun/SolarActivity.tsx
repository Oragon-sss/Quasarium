import { useEffect, useMemo } from 'react';
import { AdditiveBlending, BackSide, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import { noiseGLSL, sphereVertex } from '@visual/shaders/noise';

// Decorative magnetic-loop shapes, anchored to the rotating Sun, not a billboard
// or a reconstruction of the historical map's magnetic field.
export function prominencePoints(radius: number, longitude: number, latitude: number) {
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
      .multiplyScalar(radius * (0.985 + 0.19 * Math.sin(a)))
      .addScaledVector(tangent, radius * 0.12 * Math.cos(a));
  });
}
const loopFragment = `
uniform float uTime;
varying vec2 vUv;
${noiseGLSL}
void main(){
  float filament=.65+.35*sin(vUv.x*100.-uTime*.4);
  float fine=.75+.25*noise3(vec3(vUv*38.,uTime*.02));
  float edge=pow(abs(sin(vUv.y*6.283185)),.4);
  gl_FragColor=vec4(vec3(1.,.24,.035)*(1.+edge*.5),(.3+.5*edge)*filament*fine);
  #include <colorspace_fragment>
}`;
const coronaFragment = `
varying vec3 vNormal,vView,vPosition;
${noiseGLSL}
void main(){
  float facing=abs(dot(normalize(vNormal),normalize(vView)));
  float streamer=.55+.45*pow(noise3(normalize(vPosition)*18.),2.);
  float alpha=pow(facing,2.2)*.13*streamer;
  gl_FragColor=vec4(vec3(1.,.65,.28),alpha);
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
  const loops = useMemo(
    () =>
      [
        [0.95, 0.22],
        [-1.15, -0.3],
        [2.6, 0.15],
      ]
        .slice(0, low ? 2 : 3)
        .map(
          ([longitude, latitude]) =>
            new TubeGeometry(
              new CatmullRomCurve3(prominencePoints(radius, longitude!, latitude!)),
              low ? 24 : 40,
              radius * 0.006,
              5,
              false,
            ),
        ),
    [radius, low],
  );
  useEffect(() => () => loops.forEach((geometry) => geometry.dispose()), [loops]);
  return (
    <>
      <mesh raycast={() => null}>
        <sphereGeometry args={[radius * 1.17, low ? 32 : 48, low ? 24 : 32]} />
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
            vertexShader={sphereVertex}
            fragmentShader={loopFragment}
            uniforms={time}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
      ))}
    </>
  );
}
