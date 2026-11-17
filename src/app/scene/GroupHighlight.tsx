import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, Color, type Points } from 'three';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { useEngineStore } from '@core/engine/engineStore';
import { groupById, groupIdOf } from '@core/engine/bodyCategories';
import { sceneBodies } from './sceneBodies';

const MAX_MEMBERS = objectRegistry.all.length;

const vertex = `
uniform float uPxPerUnit;
attribute float aRadius;
attribute float aActive;
varying float vActive;
void main(){
  vActive=aActive;
  vec4 view=modelViewMatrix*vec4(position,1.0);
  float diameter=2.0*aRadius*uPxPerUnit/max(0.001,-view.z);
  gl_PointSize=clamp(diameter*1.35+10.0,16.0,420.0);
  gl_Position=projectionMatrix*view;
}`;

const fragment = `
uniform vec3 uColor;
uniform float uOpacity;
varying float vActive;
void main(){
  if(vActive<.5) discard;
  float d=length(gl_PointCoord*2.0-1.0);
  float ring=smoothstep(.80,.88,d)*(1.0-smoothstep(.93,1.0,d));
  if(ring<.01) discard;
  gl_FragColor=vec4(uColor,ring*uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * Soft rings around every member of the hovered body's group (its planet's
 * moon family or its category), or of a group pointed at in the side panel.
 * One draw call; positions are copied from the live body groups each frame.
 */
export function GroupHighlight() {
  const points = useRef<Points>(null);
  const gl = useThree((s) => s.gl);
  const groupId = useEngineStore((s) => s.hoveredGroup ?? (s.hoveredId ? groupIdOf(s.hoveredId) : null));
  const members = useMemo(() => (groupId ? (groupById(groupId)?.members ?? []) : []), [groupId]);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(MAX_MEMBERS * 3), 3));
    g.setAttribute('aRadius', new BufferAttribute(new Float32Array(MAX_MEMBERS), 1));
    g.setAttribute('aActive', new BufferAttribute(new Float32Array(MAX_MEMBERS), 1));
    g.setDrawRange(0, 0);
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const uniforms = useMemo(
    () => ({
      uPxPerUnit: { value: 1 },
      uColor: { value: new Color('#ffcf7a') },
      uOpacity: { value: 0.6 },
    }),
    [],
  );
  useFrame(({ size, camera }) => {
    const fov = 'fov' in camera ? (camera as { fov: number }).fov : 45;
    uniforms.uPxPerUnit.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((fov * Math.PI) / 360));
    const position = geometry.getAttribute('position') as BufferAttribute;
    const radius = geometry.getAttribute('aRadius') as BufferAttribute;
    const active = geometry.getAttribute('aActive') as BufferAttribute;
    members.forEach((id, i) => {
      const group = sceneBodies.get(id);
      if (!group) {
        active.setX(i, 0);
        return;
      }
      position.setXYZ(i, group.position.x, group.position.y, group.position.z);
      radius.setX(i, (group.userData.sceneRadius as number) ?? 0);
      active.setX(i, 1);
    });
    geometry.setDrawRange(0, members.length);
    position.needsUpdate = radius.needsUpdate = active.needsUpdate = true;
    if (points.current) points.current.visible = members.length > 0;
  });
  return (
    <points
      ref={points}
      geometry={geometry}
      frustumCulled={false}
      raycast={() => null}
      renderOrder={10}
      userData={{ groupHighlight: true }}
    >
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={false}
      />
    </points>
  );
}
