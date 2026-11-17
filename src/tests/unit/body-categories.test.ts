import { describe, expect, it } from 'vitest';
import {
  CATEGORY_ORDER,
  categoryMembers,
  groupById,
  groupIdOf,
  groupOf,
  moonCountText,
  notableMoons,
  lesserMoonCount,
  lesserMoonsText,
} from '@core/engine/bodyCategories';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { layoutLabels, type LabelAnchor } from '@core/camera/labelLayout';

describe('reader categories', () => {
  it('puts every heliocentric body except the Sun into exactly one category', () => {
    const categorised = CATEGORY_ORDER.flatMap((c) => categoryMembers(c).map((b) => b.id));
    expect(new Set(categorised).size).toBe(categorised.length);
    expect(categorised.sort()).toEqual(objectRegistry.heliocentric.map((b) => b.id).sort());
    expect(categoryMembers('terrestrial').map((b) => b.id)).toEqual(['mercury', 'venus', 'earth', 'mars']);
    expect(categoryMembers('dwarfs')).toHaveLength(5);
  });

  it('keeps only well-known moons as bodies and counts the rest from the dated census', () => {
    for (const planet of objectRegistry.primaries)
      expect(notableMoons(planet.id)).toEqual(objectRegistry.featuredMoons(planet.id));
    expect(lesserMoonCount('saturn')).toBe(293 - 7);
    expect(lesserMoonCount('jupiter')).toBe(115 - 4);
    expect(lesserMoonCount('earth')).toBe(0);
    expect(lesserMoonCount('pluto')).toBe(4);
    expect(notableMoons('saturn').map((m) => m.id)).toContain('titan');
    expect(notableMoons('jupiter').map((m) => m.names.ru)).toEqual(['Ио', 'Европа', 'Ганимед', 'Каллисто']);
    expect(notableMoons('pluto').map((m) => m.id)).toEqual(['pluto-iau-1']);
  });

  it('groups a moon with its family and a planet with its category', () => {
    expect(groupIdOf('titan')).toBe('moons:saturn');
    expect(groupOf('titan')?.title).toBe('Спутники Сатурна');
    expect(groupOf('titan')?.members).toHaveLength(7);
    expect(groupOf('titan')?.hint).toBe('7 спутников в атласе, всего известно 293');
    expect(groupOf('jupiter')?.members).toEqual(['jupiter', 'saturn']);
    expect(groupIdOf('sun')).toBeNull();
    expect(groupById('category:nope')).toBeNull();
  });

  it('declines «мелкий спутник» correctly', () => {
    expect([1, 4, 13, 21, 24, 111, 286].map(lesserMoonsText)).toEqual([
      '1 мелкий спутник',
      '4 мелких спутника',
      '13 мелких спутников',
      '21 мелкий спутник',
      '24 мелких спутника',
      '111 мелких спутников',
      '286 мелких спутников',
    ]);
  });

  it('declines «спутник» correctly', () => {
    expect([1, 2, 5, 11, 21, 22, 111, 293].map(moonCountText)).toEqual([
      '1 спутник',
      '2 спутника',
      '5 спутников',
      '11 спутников',
      '21 спутник',
      '22 спутника',
      '111 спутников',
      '293 спутника',
    ]);
  });
});

describe('label stability', () => {
  const safe = { x: 0, y: 0, width: 800, height: 600 };
  const anchor = (id: string, x: number, y: number): LabelAnchor => ({
    id,
    x,
    y,
    radius: 6,
    width: 70,
    height: 24,
  });

  it('keeps a label in its previous slot while that slot stays free', () => {
    const first = layoutLabels([anchor('mars', 400, 300)], safe, null);
    expect(first[0]!.slot).toBe(0);
    const kept = layoutLabels([anchor('mars', 404, 302)], safe, null, new Map([['mars', 3]]));
    expect(kept[0]!.slot).toBe(3);
  });

  it('falls back to the normal search when the previous slot is taken', () => {
    const placed = layoutLabels(
      [anchor('earth', 400, 300), anchor('moon', 402, 301)],
      safe,
      null,
      new Map([
        ['earth', 0],
        ['moon', 0],
      ]),
    );
    expect(placed).toHaveLength(2);
    expect(placed[1]!.slot).not.toBe(0);
  });
});
