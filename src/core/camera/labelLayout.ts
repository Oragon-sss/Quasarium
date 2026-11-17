export interface LabelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface LabelAnchor {
  id: string;
  x: number;
  y: number;
  radius: number;
  width: number;
  height: number;
}
export interface PlacedLabel extends LabelRect {
  id: string;
  anchor: LabelAnchor;
  /** Index of the chosen candidate slot; feed it back to keep the label still. */
  slot: number;
}

export function overlaps(a: LabelRect, b: LabelRect, gap = 8): boolean {
  return (
    a.x < b.x + b.width + gap &&
    a.x + a.width + gap > b.x &&
    a.y < b.y + b.height + gap &&
    a.y + a.height + gap > b.y
  );
}

function coversBody(rect: LabelRect, body: LabelAnchor): boolean {
  const x = Math.max(rect.x, Math.min(body.x, rect.x + rect.width));
  const y = Math.max(rect.y, Math.min(body.y, rect.y + rect.height));
  return Math.hypot(body.x - x, body.y - y) < body.radius + 8;
}

/**
 * Decorative labels may be omitted if no safe nearby slot exists. Never move the world.
 * `preferred` maps a label to the slot it used last frame; that slot is tried
 * first, so labels do not jump between sides while bodies drift.
 */
export function layoutLabels(
  anchors: readonly LabelAnchor[],
  safe: LabelRect,
  suppressed: string | null,
  preferred?: ReadonlyMap<string, number>,
): PlacedLabel[] {
  const placed: PlacedLabel[] = [];
  for (const anchor of anchors) {
    if (anchor.id === suppressed || anchor.width > safe.width || anchor.height > safe.height) continue;
    const { x, y, radius: r, width: w, height: h } = anchor;
    const slots: Array<[number, number]> = [];
    for (const extra of [0, 28, 56, 84]) {
      const d = r + 14 + extra;
      const candidates: Array<[number, number]> = [
        [x - w / 2, y - d - h],
        [x + d, y - h / 2],
        [x - d - w, y - h / 2],
        [x - w / 2, y + d],
        [x + d, y - d - h],
        [x - d - w, y - d - h],
        [x + d, y + d],
        [x - d - w, y + d],
      ];
      slots.push(...candidates);
    }
    const previous = preferred?.get(anchor.id);
    const order = slots.map((_, i) => i);
    if (previous !== undefined && previous < slots.length) order.unshift(previous);
    for (const slot of order) {
      const [cx, cy] = slots[slot]!;
      const rect = {
        x: Math.max(safe.x, Math.min(cx, safe.x + safe.width - w)),
        y: Math.max(safe.y, Math.min(cy, safe.y + safe.height - h)),
        width: w,
        height: h,
      };
      if (placed.some((p) => overlaps(p, rect)) || anchors.some((b) => coversBody(rect, b))) continue;
      placed.push({ ...rect, id: anchor.id, anchor, slot });
      break;
    }
  }
  return placed;
}
