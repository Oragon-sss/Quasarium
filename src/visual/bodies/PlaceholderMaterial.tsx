import { useMemo } from 'react';
import { Color, type Vector3 } from 'three';
import { sphereVertex } from '@visual/shaders/noise';

export const PLACEHOLDER_DISCLOSURE =
  'Болванка: условная цветная сфера, не фотография, не карта поверхности и не модель рельефа. Научные данные ниже сохранены отдельно.';
const colors: Record<string, string> = {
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
varying vec3 vPosition,vNormal,vView;
void main(){
  float light=max(0.,dot(normalize(vPosition),normalize(uSun)));
  float facing=max(0.,dot(normalize(vNormal),normalize(vView)));
  vec3 color=uColor*(.38+.62*pow(light,.7))*(.75+.25*sqrt(facing));
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function PlaceholderMaterial({ id, sunDirection }: { id: string; sunDirection: Vector3 }) {
  const uniforms = useMemo(
    () => ({ uColor: { value: new Color(colors[id] ?? '#aba8a1') }, uSun: { value: sunDirection } }),
    [id, sunDirection],
  );
  return <shaderMaterial vertexShader={sphereVertex} fragmentShader={fragment} uniforms={uniforms} />;
}
