import { describe, expect, it } from 'vitest';
import { createOrbitGeometry } from '@visual/orbits/orbitGeometry';

describe('owned orbit geometry', () => {
  it('keeps its position attribute attached during disposal', () => {
    const points = new Float32Array([1, 0, 0, 0, 1, 0]);
    const geometry = createOrbitGeometry(points);
    const attribute = geometry.getAttribute('position');
    expect(attribute.count).toBe(2);
    expect(attribute.array).toBe(points);
    let observed = false;
    geometry.addEventListener('dispose', () => {
      observed = true;
      expect(geometry.getAttribute('position')).toBe(attribute);
    });
    geometry.dispose();
    expect(observed).toBe(true);
  });
  it('owns independent geometries when the orbit is replaced', () => {
    const first = createOrbitGeometry(new Float32Array([1, 2, 3]));
    const second = createOrbitGeometry(new Float32Array([4, 5, 6]));
    expect(second).not.toBe(first);
    expect(second.getAttribute('position')).not.toBe(first.getAttribute('position'));
    first.dispose();
    expect([...second.getAttribute('position').array]).toEqual([4, 5, 6]);
    second.dispose();
  });
});
