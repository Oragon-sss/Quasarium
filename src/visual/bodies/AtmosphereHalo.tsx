import { forwardRef, useEffect, useMemo } from 'react';
import { AdditiveBlending, BackSide, Color, SphereGeometry, type Mesh, type Vector3 } from 'three';

/**
 * Disclosed decorative limb glow for bodies with a substantial atmosphere.
 * It suggests haze at the edge of the disc and is brighter on the day side;
 * it is not radiative transfer, and its thickness is exaggerated for visibility.
 */
export const ATMOSPHERE_HALOS: Readonly<Record<string, { color: string; scale: number; strength: number }>> =
  {
    venus: { color: '#f6e2a6', scale: 1.05, strength: 0.75 },
    mars: { color: '#e6a782', scale: 1.025, strength: 0.35 },
    jupiter: { color: '#f0dcbc', scale: 1.025, strength: 0.35 },
    saturn: { color: '#f2e2bd', scale: 1.025, strength: 0.35 },
    uranus: { color: '#bff4f6', scale: 1.04, strength: 0.6 },
    neptune: { color: '#7fa2ff', scale: 1.04, strength: 0.7 },
    titan: { color: '#f0ae52', scale: 1.07, strength: 0.7 },
    pluto: { color: '#a9c4ef', scale: 1.02, strength: 0.35 },
  };

export const ATMOSPHERE_HALO_DISCLOSURE =
  'Светящийся край — условное изображение атмосферы: её толщина увеличена, чтобы её было видно.';

const vertex = `
varying vec3 vNormalW, vViewW, vPosW;
void main(){
  vec4 world=modelMatrix*vec4(position,1.0);
  vPosW=world.xyz;
  vNormalW=normalize(mat3(modelMatrix)*normal);
  vViewW=normalize(cameraPosition-world.xyz);
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const fragment = `
uniform vec3 uTint, uSun;
uniform float uStrength, uMuLimb;
varying vec3 vNormalW, vViewW, vPosW;
void main(){
  // Back faces keep the outward normal. mu is 0 at the halo's outer edge and
  // uMuLimb where the planet's limb hides it: brightest at the limb, fading out.
  float mu=abs(dot(normalize(vNormalW),normalize(vViewW)));
  float rim=pow(clamp(mu/uMuLimb,0.0,1.0),2.2);
  float day=.25+.75*smoothstep(-.35,.6,dot(normalize(vNormalW),normalize(uSun)));
  gl_FragColor=vec4(uTint*rim*day*uStrength,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const AtmosphereHalo = forwardRef<
  Mesh,
  { id: string; radius: number; sunDirection: Vector3; visible?: boolean }
>(function AtmosphereHalo({ id, radius, sunDirection, visible = true }, ref) {
  const spec = ATMOSPHERE_HALOS[id];
  const geometry = useMemo(
    () => (spec ? new SphereGeometry(radius * spec.scale, 48, 32) : null),
    [radius, spec],
  );
  useEffect(() => () => geometry?.dispose(), [geometry]);
  const uniforms = useMemo(
    () => ({
      uTint: { value: new Color(spec?.color ?? '#ffffff') },
      uSun: { value: sunDirection },
      uStrength: { value: spec?.strength ?? 0 },
      uMuLimb: { value: Math.sqrt(1 - 1 / (spec?.scale ?? 2) ** 2) },
    }),
    [spec, sunDirection],
  );
  if (!spec || !geometry) return null;
  return (
    <mesh
      ref={ref}
      geometry={geometry}
      visible={visible}
      raycast={() => undefined}
      userData={{ atmosphereHalo: id }}
    >
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={fragment}
        transparent
        depthWrite={false}
        side={BackSide}
        blending={AdditiveBlending}
      />
    </mesh>
  );
});
