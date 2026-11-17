/**
 * Layers added after the frozen E/P1 generators. Earlier generators rebuild a
 * body from their own baseline and then compose these layers on top, so every
 * check compares against the same final record.
 */
import type { CelestialBody } from '../src/data/schema/celestialBody';
import { applyFactsheet, FACTSHEET_IDS } from './planet-factsheet';
import { applyHighlights, HIGHLIGHT_IDS } from './body-highlights';
import { trimRetired } from './retired-bodies';

export function applyLaterLayers(body: CelestialBody): CelestialBody {
  // Last: drop moons removed from the atlas (ADR-0008) from a parent's featured list.
  return trimRetired(applyHighlights(applyFactsheet(body)));
}
export const LATER_LAYER_IDS = [...new Set([...FACTSHEET_IDS, ...HIGHLIGHT_IDS])];
