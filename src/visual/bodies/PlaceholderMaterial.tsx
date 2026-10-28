import { useMemo, useLayoutEffect } from 'react';
import { Color, Vector2, type Vector3 } from 'three';
import { hasRingModel, ringModels, ringTransforms, ringProfileUniforms, ringShadowGLSL } from './rings';
import { sphereVertex } from '@visual/shaders/noise';
import { prototypeShape } from '@core/scale/CoordinateMapper';

export const PLACEHOLDER_DISCLOSURE =
  'Болванка: условная геометрическая модель, не фотография, не карта поверхности и не модель рельефа. Научные данные ниже сохранены отдельно.';
const colors: Record<string, string> = {
  ceres: '#a29b92',
  pluto: '#bfae96',
  eris: '#d9dbdb',
  haumea: '#c9cccf',
  makemake: '#b69c88',
  mercury: '#9d948b',
  venus: '#d9bd83',
  mars: '#bd6e49',
  jupiter: '#c3a785',
  saturn: '#d3c093',
  uranus: '#93cbd1',
  neptune: '#4779bd',
  io: '#c8b26a',
  europa: '#d4ccba',
  titan: '#bc9b66',
  triton: '#b4bcc6',
};
const fragment = `
uniform vec3 uColor,uSun;
uniform vec3 uShape;
uniform vec3 uRingNormal;
uniform vec2 uRingBounds;
uniform float uRingStyle;
uniform bool uInspectionLight;
varying vec3 vPosition,vNormal,vView;
${ringShadowGLSL}
void main(){
  float light=max(0.,dot(normalize(vPosition/(uShape*uShape)),normalize(uSun)));
  if(uRingStyle>0.0) light*=ringTransmission(normalize(vPosition),normalize(uSun),uRingNormal,uRingBounds,uRingStyle);
  float facing=max(0.,dot(normalize(vNormal),normalize(vView)));
  float shade=uInspectionLight ? .38+.62*pow(light,.7) : .085+.915*pow(light,.7);
  vec3 color=uColor*shade*(.75+.25*sqrt(facing));
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function PlaceholderMaterial({
  id,
  sunDirection,
  ringsVisible = true,
  inspectionLight = false,
}: {
  id: string;
  sunDirection: Vector3;
  ringsVisible?: boolean;
  inspectionLight?: boolean;
}) {
  const model = hasRingModel(id) ? ringModels[id] : null;
  const uniforms = useMemo(
    () => ({
      uColor: { value: new Color(colors[id] ?? '#aba8a1') },
      uSun: { value: sunDirection },
      uShape: { value: prototypeShape(id) },
      uRingNormal: { value: ringTransforms[hasRingModel(id) ? id : 'saturn'].normal },
      uRingBounds: { value: new Vector2(model?.inner ?? 0, model?.outer ?? 0) },
      uRingStyle: { value: model?.style ?? 0 },
      uInspectionLight: { value: false },
      ...ringProfileUniforms(id),
    }),
    [id, sunDirection, model],
  );
  useLayoutEffect(() => {
    uniforms.uRingStyle.value = ringsVisible ? (model?.style ?? 0) : 0;
    uniforms.uInspectionLight.value = inspectionLight;
  }, [ringsVisible, model, uniforms, inspectionLight]);
  return <shaderMaterial vertexShader={sphereVertex} fragmentShader={fragment} uniforms={uniforms} />;
}
