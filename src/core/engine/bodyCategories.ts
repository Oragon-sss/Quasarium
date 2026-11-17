import type { CelestialBody } from '@data/schema/celestialBody';
import { objectRegistry } from './ObjectRegistry';

/**
 * Reader-facing grouping of the atlas bodies. Categories are a presentation
 * choice for navigation and hover highlights; they never change scientific data.
 * Small-body groups come from the sourced `classification.groups` field.
 */
export type CategoryId =
  | 'terrestrial'
  | 'gas-giants'
  | 'ice-giants'
  | 'dwarfs'
  | 'near-earth'
  | 'main-belt'
  | 'trojans'
  | 'centaurs';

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

const SMALL_BODY_CATEGORIES: Record<string, CategoryId> = {
  near_earth: 'near-earth',
  main_belt: 'main-belt',
  trojan: 'trojans',
  centaur: 'centaurs',
};

export const CATEGORY_INFO: Record<CategoryId, { title: string; hint: string }> = {
  terrestrial: { title: 'Планеты земной группы', hint: 'каменные планеты рядом с Солнцем' },
  'gas-giants': { title: 'Газовые гиганты', hint: 'огромные планеты из водорода и гелия' },
  'ice-giants': { title: 'Ледяные гиганты', hint: 'далёкие планеты, богатые льдами' },
  dwarfs: { title: 'Карликовые планеты', hint: 'круглые, но не расчистили свою орбиту' },
  'near-earth': { title: 'Околоземные астероиды', hint: 'подходят близко к орбите Земли' },
  'main-belt': { title: 'Пояс астероидов', hint: 'между Марсом и Юпитером' },
  trojans: { title: 'Троянцы Юпитера', hint: 'идут по орбите Юпитера впереди и позади него' },
  centaurs: { title: 'Кентавры', hint: 'ледяные тела между Юпитером и Нептуном' },
};

/** Navigation order of the categories in the side panel. */
export const CATEGORY_ORDER: readonly CategoryId[] = [
  'terrestrial',
  'gas-giants',
  'ice-giants',
  'dwarfs',
  'near-earth',
  'main-belt',
  'trojans',
  'centaurs',
];

/**
 * Moons most readers have heard of. Editorial, not scientific: every other
 * confirmed moon stays in the atlas and is one click away.
 */
const NOTABLE_MOONS: Record<string, readonly string[]> = {
  jupiter: ['io', 'europa', 'ganymede', 'callisto'],
  saturn: ['mimas', 'enceladus', 'tethys', 'dione', 'rhea', 'titan', 'iapetus'],
  uranus: ['miranda', 'ariel', 'umbriel', 'titania', 'oberon'],
  neptune: ['triton', 'neptune-iau-8', 'neptune-iau-2'],
  pluto: ['pluto-iau-1'],
};

/** Families this small are shown whole. */
const SMALL_FAMILY = 3;

export function categoryOf(body: CelestialBody): CategoryId | null {
  if (body.kind === 'planet') return PLANET_CATEGORIES[body.id] ?? null;
  if (body.kind === 'dwarf_planet') return 'dwarfs';
  if (body.kind === 'small_body') {
    const group = body.classification?.groups[0];
    return group ? (SMALL_BODY_CATEGORIES[group] ?? null) : null;
  }
  return null;
}

export function categoryMembers(category: CategoryId): CelestialBody[] {
  return objectRegistry.heliocentric.filter((body) => categoryOf(body) === category);
}

/** Moons listed under their planet by default, in the data's own order. */
export function notableMoons(planetId: string): CelestialBody[] {
  const all = objectRegistry.featuredMoons(planetId);
  if (all.length <= SMALL_FAMILY) return all;
  const notable = new Set(NOTABLE_MOONS[planetId] ?? []);
  return all.filter((moon) => notable.has(moon.id));
}

/** The rest of the confirmed family, revealed on request. */
export function otherMoons(planetId: string): CelestialBody[] {
  const shown = new Set(notableMoons(planetId).map((moon) => moon.id));
  return objectRegistry.featuredMoons(planetId).filter((moon) => !shown.has(moon.id));
}

export function isNotableMoon(body: CelestialBody): boolean {
  return body.kind === 'moon' && notableMoons(body.parentId!).some((moon) => moon.id === body.id);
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

export function groupById(id: string): BodyGroup | null {
  if (id.startsWith('moons:')) {
    const planetId = id.slice('moons:'.length);
    const members = objectRegistry.featuredMoons(planetId).map((moon) => moon.id);
    if (!members.length) return null;
    return {
      id,
      title: moonFamilyTitle(planetId),
      hint: `${moonCountText(members.length)} в атласе`,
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
