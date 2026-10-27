import { useLayoutEffect, useMemo } from 'react';
import { Color, DoubleSide, Vector2, type Vector3 } from 'three';
import { ringModels, ringTransforms, ringProfileUniforms, ringShadowGLSL } from './rings';

const vertex = `
uniform mat3 uRingMatrix;
uniform float uRadius;
varying vec3 vRingPosition;
void main(){
  vRingPosition=uRingMatrix*position/uRadius;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;
const fragment = `
uniform vec3 uColor,uSun,uRingNormal;
uniform vec2 uRingBounds;
uniform float uRingStyle;
uniform bool uInspectionLight;
varying vec3 vRingPosition;
${ringShadowGLSL}
void main(){
  float alpha=ringDensity(vRingPosition,uRingBounds,uRingStyle);
  if(alpha<.005) discard;
  vec3 light=normalize(uSun);
  float incidence=abs(dot(uRingNormal,light));
  float direct=sqrt(incidence)*planetTransmission(vRingPosition,light);
  float brightness=uInspectionLight ? .40+.60*direct : .08+.92*direct;
  gl_FragColor=vec4(uColor*brightness,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function PlanetRings({
  id,
  radius,
  sunDirection,
  inspectionLight,
  visible = true,
}: {
  id: keyof typeof ringModels;
  radius: number;
  sunDirection: Vector3;
  inspectionLight: boolean;
  visible?: boolean;
}) {
  const model = ringModels[id];
  const transform = ringTransforms[id];
  const uniforms = useMemo(
    () => ({
      uColor: { value: new Color(model.color) },
      uSun: { value: sunDirection },
      uRingMatrix: { value: transform.matrix },
      uRingNormal: { value: transform.normal },
      ...ringProfileUniforms(id),
      uRadius: { value: radius },
      uRingBounds: { value: new Vector2(model.inner, model.outer) },
      uRingStyle: { value: model.style },
      uInspectionLight: { value: false },
    }),
    [model, radius, sunDirection, id, transform],
  );
  useLayoutEffect(() => {
    uniforms.uInspectionLight.value = inspectionLight;
  }, [uniforms, inspectionLight]);
  return (
    <mesh
      rotation={transform.rotation}
      visible={visible}
      raycast={() => undefined}
      userData={{ ringModel: id }}
    >
      <ringGeometry args={[radius * model.inner, radius * model.outer, 128]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        side={DoubleSide}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
