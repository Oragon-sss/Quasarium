import { useMemo } from 'react';
import { AdditiveBlending, BackSide, Color } from 'three';
import { sphereVertex } from '@visual/shaders/noise';

const fragment = `
uniform vec3 uTint;
varying vec3 vNormal, vView;
void main() {
  float mu=abs(dot(normalize(vNormal),normalize(vView)));
  float glow=pow(mu,.4)*pow(1.0-mu,4.0)*5.0;
  gl_FragColor=vec4(uTint,glow);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Decorative rim only; not atmospheric scattering, altitude or a physical radius. */
export function IllustratedAtmosphere({ radius, active }: { radius: number; active: boolean }) {
  const uniforms = useMemo(() => ({ uTint: { value: new Color('#369dff') } }), []);
  return (
    <mesh visible={active} raycast={() => undefined} userData={{ illustratedHalo: true }}>
      <sphereGeometry args={[radius * 1.055, 48, 32]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={sphereVertex}
        fragmentShader={fragment}
        transparent
        depthWrite={false}
        side={BackSide}
        blending={AdditiveBlending}
      />
    </mesh>
  );
}
