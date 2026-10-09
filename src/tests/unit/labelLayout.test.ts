import { describe, expect, it } from 'vitest';
import { layoutLabels, overlaps, type LabelAnchor } from '@core/camera/labelLayout';
const safe = { x: 12, y: 60, width: 366, height: 420 };
const anchor = (id: string, x = 120, y = 220, radius = 5): LabelAnchor => ({
  id,
  x,
  y,
  radius,
  width: 64,
  height: 32,
});
describe('screen-space labels', () => {
  it('separates nearly coincident Earth/Moon names', () => {
    const result = layoutLabels([anchor('earth'), anchor('moon', 122, 221)], safe, null);
    expect(result).toHaveLength(2);
    expect(overlaps(result[0]!, result[1]!)).toBe(false);
  });
  it('does not duplicate the focused name in the status', () => {
    expect(layoutLabels([anchor('earth'), anchor('moon')], safe, 'earth').map((p) => p.id)).toEqual(['moon']);
  });
  it('keeps labels inside measured safe bounds near every edge', () => {
    for (const x of [0, 390])
      for (const y of [0, 500]) {
        for (const rect of layoutLabels([anchor('moon', x, y)], safe, null)) {
          expect(rect.x).toBeGreaterThanOrEqual(safe.x);
          expect(rect.y).toBeGreaterThanOrEqual(safe.y);
          expect(rect.x + rect.width).toBeLessThanOrEqual(safe.x + safe.width);
          expect(rect.y + rect.height).toBeLessThanOrEqual(safe.y + safe.height);
        }
      }
  });
  it('omits labels when the viewport is occupied by the body', () => {
    expect(layoutLabels([anchor('sun', 180, 260, 1000)], safe, null)).toEqual([]);
  });
  it('does not mutate anchors and is deterministic', () => {
    const input = [anchor('earth'), anchor('moon')],
      before = JSON.stringify(input);
    expect(layoutLabels(input, safe, null)).toEqual(layoutLabels(input, safe, null));
    expect(JSON.stringify(input)).toBe(before);
  });
});
