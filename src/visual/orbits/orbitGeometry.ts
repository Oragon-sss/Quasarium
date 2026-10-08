import { BufferAttribute, BufferGeometry } from 'three';

/** The attribute belongs to the complete geometry, not a detachable React child.
 * Three's dispose listener must still see it to delete its uploaded GPU buffer.
 */
export function createOrbitGeometry(positions: Float32Array): BufferGeometry {
  return new BufferGeometry().setAttribute('position', new BufferAttribute(positions, 3));
}
