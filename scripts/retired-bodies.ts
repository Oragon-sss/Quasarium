/**
 * Bodies removed from the atlas by owner decision 2026-11-17 (ADR-0008).
 * Generators still rebuild whole source families from frozen snapshots; this
 * list tells them which records must no longer exist and which moons to drop
 * from a parent's `satellites.featured`.
 */
import { existsSync, readFileSync } from 'node:fs';

export const RETIRED_PATH = 'data/retired-bodies-2026-11-17.json';
const retired = new Set(
  (JSON.parse(readFileSync(RETIRED_PATH, 'utf8')) as { bodies: Array<{ id: string }> }).bodies.map(
    (b) => b.id,
  ),
);

export function isRetired(id: string): boolean {
  return retired.has(id);
}

/** Throws if a retired record came back; returns true so callers can `continue`. */
export function skipRetired(id: string): boolean {
  if (!retired.has(id)) return false;
  if (existsSync(`src/data/bodies/${id}.json`))
    throw new Error(`Retired body is back in the catalogue: ${id}`);
  return true;
}

export function trimRetired<T>(body: T): T {
  const satellites = (body as { satellites?: { featured?: string[] } | null }).satellites;
  if (!satellites?.featured) return body;
  return {
    ...body,
    satellites: { ...satellites, featured: satellites.featured.filter((id) => !retired.has(id)) },
  };
}
