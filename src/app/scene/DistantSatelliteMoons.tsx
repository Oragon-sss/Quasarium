import { useEffect, useMemo, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, type Group } from 'three';
import { objectRegistry } from '@core/engine/ObjectRegistry';

/** One persistent draw for far moons; exact same world centres as their logical groups. */
export function DistantSatelliteMoons({
  groups,
  parentId,
}: {
  groups: MutableRefObject<Map<string, Group>>;
  parentId: string;
}) {
  const ids = useMemo(() => objectRegistry.featuredMoons(parentId).map((b) => b.id), [parentId]);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(ids.length * 3), 3));
    g.setAttribute('aVisible', new BufferAttribute(new Float32Array(ids.length), 1));
    return g;
  }, [ids]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    const position = geometry.getAttribute('position') as BufferAttribute;
    const active = geometry.getAttribute('aVisible') as BufferAttribute;
    ids.forEach((id, i) => {
      const group = groups.current.get(id);
      if (group) position.setXYZ(i, group.position.x, group.position.y, group.position.z);
      active.setX(i, group?.userData.distantPoint ? 1 : 0);
    });
    position.needsUpdate = active.needsUpdate = true;
  });
  return (
    <points
      geometry={geometry}
      frustumCulled={false}
      raycast={() => null}
      userData={{ distantMoonFamily: parentId }}
    >
      <shaderMaterial
        depthWrite={false}
        vertexShader={`attribute float aVisible; varying float vActive;
          void main(){vActive=aVisible; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=2.;}`}
        fragmentShader={`varying float vActive;
          void main(){if(vActive<.5 || distance(gl_PointCoord,vec2(.5))>.5)discard; gl_FragColor=vec4(.65,.64,.62,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          }`}
      />
    </points>
  );
}
