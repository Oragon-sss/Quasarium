import type { CelestialBody } from '@data/schema/celestialBody';
import { objectRegistry } from './ObjectRegistry';

/**
 * Reader-facing grouping of the atlas bodies. Categories are a presentation
 * choice for navigation and hover highlights; they never change scientific data.
 */
export type CategoryId = 'terrestrial' | 'gas-giants' | 'ice-giants' | 'dwarfs';

export interface BodyGroup {
  id: string;
  title: string;
  /** Short reader explanation shown with the group highlight. */
  hint: string;
  members: string[];
}

const PLANET_CATEGORIES: Record<string, CategoryId> = {
  mercury: 'terrestrial',
  venus: 'terrestrial',
  earth: 'terrestrial',
  mars: 'terrestrial',
  jupiter: 'gas-giants',
  saturn: 'gas-giants',
  uranus: 'ice-giants',
  neptune: 'ice-giants',
};

export const CATEGORY_INFO: Record<CategoryId, { title: string; hint: string }> = {
  terrestrial: { title: 'Планеты земной группы', hint: 'каменные планеты рядом с Солнцем' },
  'gas-giants': { title: 'Газовые гиганты', hint: 'огромные планеты из водорода и гелия' },
  'ice-giants': { title: 'Ледяные гиганты', hint: 'далёкие планеты, богатые льдами' },
  dwarfs: { title: 'Карликовые планеты', hint: 'круглые, но не расчистили свою орбиту' },
};

/** Navigation order of the categories in the side panel. */
export const CATEGORY_ORDER: readonly CategoryId[] = ['terrestrial', 'gas-giants', 'ice-giants', 'dwarfs'];

export function categoryOf(body: CelestialBody): CategoryId | null {
  if (body.kind === 'planet') return PLANET_CATEGORIES[body.id] ?? null;
  if (body.kind === 'dwarf_planet') return 'dwarfs';
  return null;
}

export function categoryMembers(category: CategoryId): CelestialBody[] {
  return objectRegistry.heliocentric.filter((body) => categoryOf(body) === category);
}

/** Moons listed under their planet by default, in the data's own order. */
export function notableMoons(planetId: string): CelestialBody[] {
  // ADR-0008: the atlas keeps only well-known moons, listed in `satellites.featured`.
  return objectRegistry.featuredMoons(planetId);
}

/**
 * Confirmed moons that are not individual atlas bodies (ADR-0008): the dated,
 * sourced known count minus the moons kept in the scene.
 */
export function lesserMoonCount(planetId: string): number {
  const body = objectRegistry.require(planetId).body;
  const known = body.satellites?.knownCount ?? 0;
  return Math.max(0, known - objectRegistry.featuredMoons(planetId).length);
}

const GENITIVE: Record<string, string> = {
  earth: 'Земли',
  mars: 'Марса',
  jupiter: 'Юпитера',
  saturn: 'Сатурна',
  uranus: 'Урана',
  neptune: 'Нептуна',
  pluto: 'Плутона',
  eris: 'Эриды',
  haumea: 'Хаумеа',
  makemake: 'Макемаке',
  ceres: 'Цереры',
};

/** «Сатурна», «Плутона» — the parent's name in the genitive case. */
export function genitiveOf(planetId: string): string {
  return GENITIVE[planetId] ?? objectRegistry.require(planetId).body.names.ru;
}

export function moonFamilyTitle(planetId: string): string {
  return `Спутники ${GENITIVE[planetId] ?? objectRegistry.require(planetId).body.names.ru}`;
}

export function moonCountText(n: number): string {
  const tail = n % 100;
  const last = n % 10;
  const word =
    tail >= 11 && tail <= 14
      ? 'спутников'
      : last === 1
        ? 'спутник'
        : last >= 2 && last <= 4
          ? 'спутника'
          : 'спутников';
  return `${n} ${word}`;
}

/** «4 мелких спутника», «111 мелких спутников», «21 мелкий спутник». */
export function lesserMoonsText(n: number): string {
  const tail = n % 100;
  const last = n % 10;
  if (tail < 11 || tail > 14) {
    if (last === 1) return `${n} мелкий спутник`;
    if (last >= 2 && last <= 4) return `${n} мелких спутника`;
  }
  return `${n} мелких спутников`;
}

export function groupById(id: string): BodyGroup | null {
  if (id.startsWith('moons:')) {
    const planetId = id.slice('moons:'.length);
    const members = notableMoons(planetId).map((moon) => moon.id);
    if (!members.length) return null;
    const lesser = lesserMoonCount(planetId);
    return {
      id,
      title: moonFamilyTitle(planetId),
      hint: lesser
        ? `${moonCountText(members.length)} в атласе, всего известно ${members.length + lesser}`
        : moonCountText(members.length),
      members,
    };
  }
  const category = id.slice('category:'.length) as CategoryId;
  if (!id.startsWith('category:') || !CATEGORY_INFO[category]) return null;
  return { id, ...CATEGORY_INFO[category], members: categoryMembers(category).map((body) => body.id) };
}

/** A moon belongs to its planet's family; everything else to its category. */
export function groupIdOf(bodyId: string): string | null {
  const body = objectRegistry.get(bodyId)?.body;
  if (!body) return null;
  if (body.kind === 'moon') return `moons:${body.parentId}`;
  const category = categoryOf(body);
  return category ? `category:${category}` : null;
}

export function groupOf(bodyId: string): BodyGroup | null {
  const id = groupIdOf(bodyId);
  return id ? groupById(id) : null;
}
