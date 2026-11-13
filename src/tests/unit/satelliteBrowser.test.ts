import { describe, it, expect } from 'vitest';
import { browseSatellites, satelliteSnapshot } from '@data/satelliteBrowser';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { catalogueURL, INITIAL_CATALOGUE, readCatalogueRoute } from '@app/routes/useSatelliteCatalogueRoute';
const active = new Set(objectRegistry.all.filter((b) => b.kind === 'moon').map((b) => b.id));
describe('dated satellite browser', () => {
  it('visits all465 identities exactly once across19 bounded pages without mutating sources', () => {
    const before = JSON.stringify(satelliteSnapshot);
    const ids: string[] = [];
    for (let page = 1; page <= 19; page++) {
      const result = browseSatellites({ ...INITIAL_CATALOGUE, page }, active);
      expect(result.total).toBe(465);
      expect(result.rows.length).toBeLessThanOrEqual(25);
      ids.push(...result.rows.map((r) => r.id));
    }
    expect(new Set(ids).size).toBe(465);
    expect(ids.sort()).toEqual(satelliteSnapshot.satellites.map((r) => r.id).sort());
    expect(JSON.stringify(satelliteSnapshot)).toBe(before);
  });
  it('separates180 active moons from285 catalogue-only rows and preserves every host count', () => {
    expect(browseSatellites({ ...INITIAL_CATALOGUE, availability: 'model' }, active).total).toBe(180);
    expect(browseSatellites({ ...INITIAL_CATALOGUE, availability: 'catalogue' }, active).total).toBe(285);
    for (const host of satelliteSnapshot.hosts)
      expect(browseSatellites({ ...INITIAL_CATALOGUE, host: host.id }, active).total).toBe(host.count);
  });
  it('finds Russian/English aliases, exact stable IDs and differently spaced temporary designations', () => {
    const search = (query: string) => browseSatellites({ ...INITIAL_CATALOGUE, query }, active).rows;
    expect(search('Европа').map((r) => r.id)).toEqual(['europa']);
    expect(search('EUROPA').map((r) => r.id)).toEqual(['europa']);
    const unnamed = satelliteSnapshot.satellites.find((r) => !r.iauName)!;
    expect(search(unnamed.designations[0]!.replace(/\s+/g, ''))).toContainEqual(unnamed);
    expect(search(unnamed.id)).toContainEqual(unnamed);
    expect(search('definitely-unknown-moon')).toEqual([]);
  });
  it('clamps pages and treats unsupported family links as all families', () => {
    expect(browseSatellites({ ...INITIAL_CATALOGUE, page: 99999 }, active).page).toBe(19);
    expect(browseSatellites({ ...INITIAL_CATALOGUE, page: -2 }, active).page).toBe(1);
    expect(browseSatellites({ ...INITIAL_CATALOGUE, host: 'not-a-planet' }, active).total).toBe(465);
    expect(browseSatellites({ ...INITIAL_CATALOGUE, host: 'mercury', page: 9 }, active)).toMatchObject({
      total: 0,
      page: 1,
      pages: 1,
      rows: [],
    });
  });
  it('round-trips deep links and filters while retaining unrelated query/hash and underlying scene', () => {
    const state = {
      ...INITIAL_CATALOGUE,
      id: 'saturn-iau-100',
      host: 'saturn',
      query: 'S/2023 S 1',
      availability: 'catalogue' as const,
      page: 3,
    };
    const url = catalogueURL(state, 'https://example.test/earth/detail?keep=1#notes');
    const parsed = new URL(url, 'https://example.test');
    expect(parsed.pathname).toBe('/earth/detail');
    expect(parsed.hash).toBe('#notes');
    expect(parsed.searchParams.get('keep')).toBe('1');
    expect(readCatalogueRoute(parsed.search)).toEqual(state);
    expect(catalogueURL(null, parsed.href)).toBe('/earth/detail?keep=1#notes');
    expect(readCatalogueRoute('')).toBeNull();
    expect(readCatalogueRoute('?moons=all&moonState=wrong&moonPage=Infinity')).toMatchObject({
      availability: 'all',
      page: 1,
      id: null,
    });
  });
});
