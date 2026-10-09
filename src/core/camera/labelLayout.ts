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

/** Decorative labels may be omitted if no safe nearby slot exists. Never move the world. */
export function layoutLabels(
  anchors: readonly LabelAnchor[],
  safe: LabelRect,
  suppressed: string | null,
): PlacedLabel[] {
  const placed: PlacedLabel[] = [];
  for (const anchor of anchors) {
    if (anchor.id === suppressed || anchor.width > safe.width || anchor.height > safe.height) continue;
    const { x, y, radius: r, width: w, height: h } = anchor;
    for (const extra of [0, 28, 56, 84]) {
      const d = r + 14 + extra;
      const candidates = [
        [x - w / 2, y - d - h],
        [x + d, y - h / 2],
        [x - d - w, y - h / 2],
        [x - w / 2, y + d],
        [x + d, y - d - h],
        [x - d - w, y - d - h],
        [x + d, y + d],
        [x - d - w, y + d],
      ];
      let found = false;
      for (const [cx, cy] of candidates) {
        const rect = {
          x: Math.max(safe.x, Math.min(cx!, safe.x + safe.width - w)),
          y: Math.max(safe.y, Math.min(cy!, safe.y + safe.height - h)),
          width: w,
          height: h,
        };
        if (placed.some((p) => overlaps(p, rect)) || anchors.some((b) => coversBody(rect, b))) continue;
        placed.push({ ...rect, id: anchor.id, anchor });
        found = true;
        break;
      }
      if (found) break;
    }
  }
  return placed;
}
