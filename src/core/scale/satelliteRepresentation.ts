/** A presentation budget, independent of identity, scientific radii and world positions. */
export const JUPITER_SURFACE_BUDGET = 12;
export function detailedSatelliteIds(
  candidates: ReadonlyArray<{ id: string; diameter: number; inView: boolean }>,
  focusedId: string | null,
): Set<string> {
  return new Set(
    candidates
      .filter((c) => c.id === focusedId || (c.inView && c.diameter >= 3))
      .slice()
      .sort(
        (a, b) =>
          Number(b.id === focusedId) - Number(a.id === focusedId) ||
          b.diameter - a.diameter ||
          a.id.localeCompare(b.id),
      )
      .slice(0, JUPITER_SURFACE_BUDGET)
      .map((c) => c.id),
  );
}
