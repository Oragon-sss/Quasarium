import { test, expect } from '../e2e/fixtures';
import type { Page } from '@playwright/test';
type Body = { id: string; uuid: string; world: number[]; radius: number; lod: string; x: number; y: number };
const expectedIds = [
  'saturn-iau-10',
  'saturn-iau-11',
  'saturn-iau-12',
  'saturn-iau-13',
  'saturn-iau-14',
  'saturn-iau-15',
  'saturn-iau-16',
  'saturn-iau-17',
  'saturn-iau-18',
  'saturn-iau-19',
  'saturn-iau-20',
  'saturn-iau-21',
  'saturn-iau-22',
  'saturn-iau-23',
  'saturn-iau-24',
  'saturn-iau-25',
  'saturn-iau-26',
  'saturn-iau-27',
  'saturn-iau-28',
  'saturn-iau-29',
  'saturn-iau-30',
  'saturn-iau-31',
  'saturn-iau-32',
  'saturn-iau-33',
  'saturn-iau-34',
  'saturn-iau-35',
  'saturn-iau-36',
  'saturn-iau-37',
  'saturn-iau-38',
  'saturn-iau-39',
  'saturn-iau-40',
  'saturn-iau-41',
  'saturn-iau-42',
  'saturn-iau-43',
  'saturn-iau-44',
  'saturn-iau-45',
  'saturn-iau-46',
  'saturn-iau-47',
  'saturn-iau-48',
  'saturn-iau-49',
  'saturn-iau-50',
  'saturn-iau-51',
  'saturn-iau-52',
  'saturn-iau-53',
  'saturn-iau-54',
  'saturn-iau-55',
  'saturn-iau-56',
  'saturn-iau-57',
  'saturn-iau-58',
  'saturn-iau-59',
  'saturn-iau-60',
  'saturn-iau-61',
  'saturn-iau-62',
  'saturn-iau-63',
  'saturn-iau-64',
  'saturn-iau-65',
  'saturn-iau-66',
  'saturn-iau-67',
  'saturn-iau-9',
  'saturn-s-2004-s12',
  'saturn-s-2004-s13',
  'saturn-s-2004-s17',
  'saturn-s-2004-s21',
  'saturn-s-2004-s24',
  'saturn-s-2004-s28',
  'saturn-s-2004-s31',
  'saturn-s-2004-s36',
  'saturn-s-2004-s37',
  'saturn-s-2004-s39',
  'saturn-s-2004-s40',
  'saturn-s-2004-s41',
  'saturn-s-2004-s42',
  'saturn-s-2004-s43',
  'saturn-s-2004-s44',
  'saturn-s-2004-s45',
  'saturn-s-2004-s46',
  'saturn-s-2004-s47',
  'saturn-s-2004-s48',
  'saturn-s-2004-s49',
  'saturn-s-2004-s50',
  'saturn-s-2004-s51',
  'saturn-s-2004-s52',
  'saturn-s-2004-s53',
  'saturn-s-2004-s54',
  'saturn-s-2004-s55',
  'saturn-s-2004-s56',
  'saturn-s-2004-s57',
  'saturn-s-2004-s58',
  'saturn-s-2004-s59',
  'saturn-s-2004-s60',
  'saturn-s-2004-s61',
  'saturn-s-2005-s4',
  'saturn-s-2005-s5',
  'saturn-s-2005-s6',
  'saturn-s-2005-s7',
  'saturn-s-2006-s1',
  'saturn-s-2006-s10',
  'saturn-s-2006-s11',
  'saturn-s-2006-s12',
  'saturn-s-2006-s13',
  'saturn-s-2006-s14',
  'saturn-s-2006-s15',
  'saturn-s-2006-s16',
  'saturn-s-2006-s17',
  'saturn-s-2006-s18',
  'saturn-s-2006-s19',
  'saturn-s-2006-s20',
  'saturn-s-2006-s21',
  'saturn-s-2006-s22',
  'saturn-s-2006-s23',
  'saturn-s-2006-s24',
  'saturn-s-2006-s25',
  'saturn-s-2006-s26',
  'saturn-s-2006-s27',
  'saturn-s-2006-s28',
  'saturn-s-2006-s29',
  'saturn-s-2006-s3',
  'saturn-s-2006-s9',
  'saturn-s-2007-s10',
  'saturn-s-2007-s11',
  'saturn-s-2007-s2',
  'saturn-s-2007-s3',
  'saturn-s-2007-s5',
  'saturn-s-2007-s6',
  'saturn-s-2007-s7',
  'saturn-s-2007-s8',
  'saturn-s-2007-s9',
  'saturn-s-2009-s1',
  'saturn-s-2009-s2',
  'saturn-s-2019-s1',
  'saturn-s-2019-s10',
  'saturn-s-2019-s11',
  'saturn-s-2019-s12',
  'saturn-s-2019-s13',
  'saturn-s-2019-s14',
  'saturn-s-2019-s15',
  'saturn-s-2019-s16',
  'saturn-s-2019-s17',
  'saturn-s-2019-s18',
  'saturn-s-2019-s19',
  'saturn-s-2019-s2',
  'saturn-s-2019-s20',
  'saturn-s-2019-s21',
  'saturn-s-2019-s22',
  'saturn-s-2019-s23',
  'saturn-s-2019-s24',
  'saturn-s-2019-s25',
  'saturn-s-2019-s26',
  'saturn-s-2019-s27',
  'saturn-s-2019-s28',
  'saturn-s-2019-s29',
  'saturn-s-2019-s3',
  'saturn-s-2019-s30',
  'saturn-s-2019-s31',
  'saturn-s-2019-s32',
  'saturn-s-2019-s33',
  'saturn-s-2019-s34',
  'saturn-s-2019-s35',
  'saturn-s-2019-s36',
  'saturn-s-2019-s37',
  'saturn-s-2019-s38',
  'saturn-s-2019-s39',
  'saturn-s-2019-s4',
  'saturn-s-2019-s40',
  'saturn-s-2019-s41',
  'saturn-s-2019-s42',
  'saturn-s-2019-s43',
  'saturn-s-2019-s44',
  'saturn-s-2019-s5',
  'saturn-s-2019-s6',
  'saturn-s-2019-s7',
  'saturn-s-2019-s8',
  'saturn-s-2019-s9',
  'saturn-s-2020-s1',
  'saturn-s-2020-s10',
  'saturn-s-2020-s11',
  'saturn-s-2020-s12',
  'saturn-s-2020-s13',
  'saturn-s-2020-s14',
  'saturn-s-2020-s15',
  'saturn-s-2020-s16',
  'saturn-s-2020-s17',
  'saturn-s-2020-s18',
  'saturn-s-2020-s19',
  'saturn-s-2020-s2',
  'saturn-s-2020-s20',
  'saturn-s-2020-s21',
  'saturn-s-2020-s22',
  'saturn-s-2020-s23',
  'saturn-s-2020-s24',
  'saturn-s-2020-s25',
  'saturn-s-2020-s26',
  'saturn-s-2020-s27',
  'saturn-s-2020-s28',
  'saturn-s-2020-s29',
  'saturn-s-2020-s3',
  'saturn-s-2020-s30',
  'saturn-s-2020-s31',
  'saturn-s-2020-s32',
  'saturn-s-2020-s33',
  'saturn-s-2020-s34',
  'saturn-s-2020-s35',
  'saturn-s-2020-s36',
  'saturn-s-2020-s37',
  'saturn-s-2020-s38',
  'saturn-s-2020-s39',
  'saturn-s-2020-s4',
  'saturn-s-2020-s40',
  'saturn-s-2020-s41',
  'saturn-s-2020-s42',
  'saturn-s-2020-s43',
  'saturn-s-2020-s44',
  'saturn-s-2020-s45',
  'saturn-s-2020-s46',
  'saturn-s-2020-s47',
  'saturn-s-2020-s48',
  'saturn-s-2020-s49',
  'saturn-s-2020-s5',
  'saturn-s-2020-s6',
  'saturn-s-2020-s7',
  'saturn-s-2020-s8',
  'saturn-s-2020-s9',
  'saturn-s-2023-s1',
  'saturn-s-2023-s10',
  'saturn-s-2023-s11',
  'saturn-s-2023-s12',
  'saturn-s-2023-s13',
  'saturn-s-2023-s14',
  'saturn-s-2023-s15',
  'saturn-s-2023-s16',
  'saturn-s-2023-s17',
  'saturn-s-2023-s18',
  'saturn-s-2023-s19',
  'saturn-s-2023-s2',
  'saturn-s-2023-s20',
  'saturn-s-2023-s21',
  'saturn-s-2023-s22',
  'saturn-s-2023-s23',
  'saturn-s-2023-s24',
  'saturn-s-2023-s25',
  'saturn-s-2023-s26',
  'saturn-s-2023-s27',
  'saturn-s-2023-s28',
  'saturn-s-2023-s29',
  'saturn-s-2023-s3',
  'saturn-s-2023-s30',
  'saturn-s-2023-s31',
  'saturn-s-2023-s32',
  'saturn-s-2023-s33',
  'saturn-s-2023-s34',
  'saturn-s-2023-s35',
  'saturn-s-2023-s36',
  'saturn-s-2023-s37',
  'saturn-s-2023-s38',
  'saturn-s-2023-s39',
  'saturn-s-2023-s4',
  'saturn-s-2023-s40',
  'saturn-s-2023-s41',
  'saturn-s-2023-s42',
  'saturn-s-2023-s43',
  'saturn-s-2023-s44',
  'saturn-s-2023-s45',
  'saturn-s-2023-s46',
  'saturn-s-2023-s47',
  'saturn-s-2023-s48',
  'saturn-s-2023-s49',
  'saturn-s-2023-s5',
  'saturn-s-2023-s50',
  'saturn-s-2023-s51',
  'saturn-s-2023-s52',
  'saturn-s-2023-s53',
  'saturn-s-2023-s54',
  'saturn-s-2023-s55',
  'saturn-s-2023-s56',
  'saturn-s-2023-s57',
  'saturn-s-2023-s58',
  'saturn-s-2023-s59',
  'saturn-s-2023-s6',
  'saturn-s-2023-s60',
  'saturn-s-2023-s61',
  'saturn-s-2023-s62',
  'saturn-s-2023-s63',
  'saturn-s-2023-s7',
  'saturn-s-2023-s8',
  'saturn-s-2023-s9',
  'jupiter-iau-10',
  'jupiter-iau-11',
  'jupiter-iau-12',
  'jupiter-iau-13',
  'jupiter-iau-14',
  'jupiter-iau-15',
  'jupiter-iau-16',
  'jupiter-iau-17',
  'jupiter-iau-18',
  'jupiter-iau-19',
  'jupiter-iau-20',
  'jupiter-iau-21',
  'jupiter-iau-22',
  'jupiter-iau-23',
  'jupiter-iau-24',
  'jupiter-iau-25',
  'jupiter-iau-26',
  'jupiter-iau-27',
  'jupiter-iau-28',
  'jupiter-iau-29',
  'jupiter-iau-30',
  'jupiter-iau-31',
  'jupiter-iau-32',
  'jupiter-iau-33',
  'jupiter-iau-34',
  'jupiter-iau-35',
  'jupiter-iau-36',
  'jupiter-iau-37',
  'jupiter-iau-38',
  'jupiter-iau-39',
  'jupiter-iau-40',
  'jupiter-iau-41',
  'jupiter-iau-42',
  'jupiter-iau-43',
  'jupiter-iau-44',
  'jupiter-iau-45',
  'jupiter-iau-46',
  'jupiter-iau-47',
  'jupiter-iau-48',
  'jupiter-iau-49',
  'jupiter-iau-5',
  'jupiter-iau-50',
  'jupiter-iau-51',
  'jupiter-iau-52',
  'jupiter-iau-53',
  'jupiter-iau-54',
  'jupiter-iau-55',
  'jupiter-iau-56',
  'jupiter-iau-57',
  'jupiter-iau-58',
  'jupiter-iau-59',
  'jupiter-iau-6',
  'jupiter-iau-60',
  'jupiter-iau-61',
  'jupiter-iau-62',
  'jupiter-iau-63',
  'jupiter-iau-64',
  'jupiter-iau-65',
  'jupiter-iau-66',
  'jupiter-iau-67',
  'jupiter-iau-68',
  'jupiter-iau-69',
  'jupiter-iau-7',
  'jupiter-iau-70',
  'jupiter-iau-71',
  'jupiter-iau-72',
  'jupiter-iau-73',
  'jupiter-iau-8',
  'jupiter-iau-9',
  'jupiter-s-2003-j10',
  'jupiter-s-2003-j12',
  'jupiter-s-2003-j16',
  'jupiter-s-2003-j23',
  'jupiter-s-2003-j24',
  'jupiter-s-2003-j4',
  'jupiter-s-2003-j9',
  'jupiter-s-2010-j3',
  'jupiter-s-2010-j4',
  'jupiter-s-2010-j5',
  'jupiter-s-2010-j6',
  'jupiter-s-2011-j3',
  'jupiter-s-2011-j4',
  'jupiter-s-2011-j5',
  'jupiter-s-2011-j6',
  'jupiter-s-2016-j3',
  'jupiter-s-2016-j4',
  'jupiter-s-2017-j10',
  'jupiter-s-2017-j11',
  'jupiter-s-2017-j12',
  'jupiter-s-2017-j13',
  'jupiter-s-2017-j14',
  'jupiter-s-2017-j15',
  'jupiter-s-2017-j16',
  'jupiter-s-2017-j17',
  'jupiter-s-2017-j18',
  'jupiter-s-2018-j2',
  'jupiter-s-2018-j3',
  'jupiter-s-2018-j4',
  'jupiter-s-2018-j5',
  'jupiter-s-2021-j1',
  'jupiter-s-2021-j2',
  'jupiter-s-2021-j3',
  'jupiter-s-2021-j4',
  'jupiter-s-2021-j5',
  'jupiter-s-2021-j6',
  'jupiter-s-2021-j7',
  'jupiter-s-2021-j8',
  'jupiter-s-2022-j1',
  'jupiter-s-2022-j2',
  'jupiter-s-2022-j3',
  'jupiter-s-2024-j1',
  'uranus-iau-10',
  'uranus-iau-11',
  'uranus-iau-12',
  'uranus-iau-13',
  'uranus-iau-14',
  'uranus-iau-15',
  'uranus-iau-16',
  'uranus-iau-17',
  'uranus-iau-18',
  'uranus-iau-19',
  'uranus-iau-20',
  'uranus-iau-21',
  'uranus-iau-22',
  'uranus-iau-23',
  'uranus-iau-24',
  'uranus-iau-25',
  'uranus-iau-26',
  'uranus-iau-27',
  'uranus-iau-28',
  'uranus-iau-6',
  'uranus-iau-7',
  'uranus-iau-8',
  'uranus-iau-9',
  'uranus-s-2023-u1',
  'neptune-iau-2',
  'neptune-iau-3',
  'neptune-iau-4',
  'neptune-iau-5',
  'neptune-iau-6',
  'neptune-iau-7',
  'neptune-iau-8',
  'neptune-iau-9',
  'neptune-iau-10',
  'neptune-iau-11',
  'neptune-iau-12',
  'neptune-iau-13',
  'neptune-iau-14',
  'neptune-s-2002-n5',
  'neptune-s-2021-n1',
  'mimas',
  'tethys',
  'hyperion',
  'umbriel',
  'vesta',
  'eros',
  'bennu',
  'achilles',
  'priamus',
  'chiron',
  'chariklo',
  'ceres',
  'pluto',
  'eris',
  'haumea',
  'makemake',
  'pluto-iau-1',
  'pluto-iau-2',
  'pluto-iau-3',
  'pluto-iau-4',
  'pluto-iau-5',
  'eris-iau-1',
  'haumea-iau-1',
  'haumea-iau-2',
  'makemake-s-2015-136472-1',
  'sun',
  'mercury',
  'venus',
  'earth',
  'moon',
  'mars',
  'phobos',
  'deimos',
  'jupiter',
  'io',
  'europa',
  'ganymede',
  'callisto',
  'saturn',
  'titan',
  'enceladus',
  'rhea',
  'dione',
  'iapetus',
  'uranus',
  'miranda',
  'ariel',
  'titania',
  'oberon',
  'neptune',
  'triton',
].sort();
test.describe.configure({ timeout: 90_000 });

test('map and procedural bodies are selectable, disclosed and never replace the world', async ({ page }) => {
  test.setTimeout(180_000);
  const maps: string[] = [],
    errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (/\/surfaces\//.test(r.url())) maps.push(r.url());
  });
  await ready(page);
  const first = identity(await bodies(page));
  const procedural = 'Поверхность нарисована программой';
  for (const [name, route, disclosure] of [
    ['Меркурий', '/mercury/detail', 'MESSENGER'],
    ['Венера', '/venus/detail', procedural],
    ['Марс', '/mars/detail', 'Viking'],
    ['Фобос', '/mars/phobos', 'Viking'],
    ['Юпитер', '/jupiter/detail', 'Hubble OPAL'],
    ['Европа', '/jupiter/europa', 'Voyager–Galileo'],
    ['Сатурн', '/saturn/detail', 'Hubble OPAL'],
    ['Титан', '/saturn/titan', procedural],
    ['Уран', '/uranus/detail', procedural],
    ['Оберон', '/uranus/oberon', procedural],
    ['Нептун', '/neptune/detail', procedural],
    ['Тритон', '/neptune/triton', 'Voyager 2'],
  ] as const) {
    await choose(page, name, route);
    const card = page.getByRole('button', { name: 'Карточка', exact: true });
    if (await card.isVisible()) await card.click();
    await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText(disclosure);
    if (await card.isVisible())
      await page.getByRole('button', { name: 'Закрыть карточку', exact: true }).click();
  }
  await choose(page, 'Европа', '/jupiter/europa');
  await page.getByRole('button', { name: 'Система: Юпитер', exact: true }).click();
  await expect(page).toHaveURL(/\/jupiter$/);
  await settled(page);
  await page.waitForTimeout(1100);
  expect(identity(await bodies(page))).toEqual(first);
  // Procedural bodies never fetch a surface; Titan's stored infrared map stays unused.
  expect(maps.filter((url) => /\/(venus|uranus|oberon|neptune|titan)-/.test(url))).toEqual([]);
  expect(maps.some((url) => /\/mars-/.test(url))).toBe(true);
  expect(errors).toEqual([]);
});
test('archived internal illustration changes pixels but keeps the default sourced view and identities', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && /WebGL|shader|compile/i.test(message.text()))
      errors.push(message.text());
  });
  type Surface = {
    id: string;
    illustrated: boolean;
    mapped: boolean;
    width: number;
    textureUuid: string;
    materialUuid: string;
    mapOffset: number;
  };
  const surface = async (id: string) =>
    (JSON.parse((await page.locator('canvas').getAttribute('data-surfaces'))!) as Surface[]).find(
      (s) => s.id === id,
    )!;
  for (const [id, route] of [
    ['earth', '/earth/detail'],
    ['moon', '/earth/moon'],
  ] as const) {
    await ready(page, route);
    await expect(page.getByLabel('Стиль поверхности', { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().surfaceStyle)).toBe(
      'map',
    );
    const lod = (await bodies(page)).find((b) => b.id === id)!.lod;
    expect(lod).toMatch(/^(low|medium|high)$/);
    const expectedWidth = ({ low: 1024, medium: 2048, high: 4096 } as Record<string, number>)[lod];
    await expect.poll(async () => (await surface(id)).width, { timeout: 15000 }).toBe(expectedWidth);
    const before = await surface(id),
      world = identity(await bodies(page)),
      camera = await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera);
    expect(before.illustrated).toBe(false);
    const body = (await bodies(page)).find((b) => b.id === id)!,
      canvas = (await page.locator('canvas').boundingBox())!;
    const clip = { x: canvas.x + body.x - 30, y: canvas.y + body.y - 30, width: 60, height: 60 };
    const original = await page.screenshot({ clip });
    await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().setSurfaceStyle('illustrated'));
    await expect.poll(async () => (await surface(id)).illustrated).toBe(true);
    const art = await page.screenshot({ clip });
    expect(art.equals(original)).toBe(false);
    await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().setSurfaceStyle('map'));
    await expect.poll(async () => (await surface(id)).illustrated).toBe(false);
    const after = await surface(id);
    expect(after.mapped).toBe(true);
    expect(after.textureUuid).toBe(before.textureUuid);
    expect(after.materialUuid).toBe(before.materialUuid);
    expect(after.mapOffset).toBe(before.mapOffset);
    expect(identity(await bodies(page))).toEqual(world);
    expect(await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera)).toEqual(camera);
    await expect(page).toHaveURL(new RegExp(route + '$'));
    for (let i = 0; i < 4; i++)
      await page.evaluate(
        (index) =>
          window.__quasariumQA.useEngineStore
            .getState()
            .setSurfaceStyle(index % 2 === 0 ? 'illustrated' : 'map'),
        i,
      );
    await expect.poll(async () => (await surface(id)).illustrated).toBe(false);
    expect((await surface(id)).materialUuid).toBe(before.materialUuid);
  }
  expect(errors).toEqual([]);
});

test('sourced view keeps the disclosed fallback if all Earth map tiers fail', async ({ page }) => {
  await page.route('**/assets/surfaces/earth-*.webp', (route) =>
    route.fulfill({ status: 404, body: 'missing map' }),
  );
  await ready(page, '/earth/detail');
  await expect(page.locator('canvas')).toHaveAttribute('data-surfaces', /"illustrated":false/);
  const mapped = () =>
    page
      .locator('canvas')
      .evaluate(
        (c) =>
          (
            JSON.parse((c as HTMLCanvasElement).dataset.surfaces!) as Array<{ id: string; mapped: boolean }>
          ).find((s) => s.id === 'earth')?.mapped,
      );
  expect(await mapped()).toBe(false);
  await expect(page.getByLabel('Стиль поверхности', { exact: true })).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().surfaceStyle))
    .toBe('map');
  expect(await mapped()).toBe(false);
  expect((await bodies(page)).map((b) => b.id).sort()).toEqual(expectedIds);
});

test('body selection is consistent across menu search keyboard and scene with explicit system overview', async ({
  page,
}) => {
  await ready(page, '/');
  const first = identity(await bodies(page));
  await choose(page, 'Земля', '/earth/detail');
  const near = await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera.distance);
  await page.getByRole('button', { name: 'Система Земля—Луна', exact: true }).click();
  await expect(page).toHaveURL(/\/earth$/);
  await settled(page);
  expect(
    await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera.distance),
  ).toBeGreaterThan(near);
  await page.getByRole('button', { name: 'Рассмотреть Землю', exact: true }).click();
  await expect(page).toHaveURL(/\/earth\/detail$/);
  await settled(page);
  await choose(page, 'Луна', '/earth/moon');
  const open = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await open.isVisible()) await open.click();
  const nested = page.getByRole('list', { name: 'Спутники Земли' });
  await expect(nested.getByRole('button', { name: 'Луна', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  );
  const nav = page.getByRole('navigation', { name: 'Навигация по объектам' });
  await expect(nav.getByRole('button', { name: 'Земля', exact: true })).not.toHaveAttribute(
    'aria-current',
    'true',
  );
  await page.getByRole('searchbox').fill('earth');
  await page.getByRole('button', { name: 'Земля Планета', exact: true }).click();
  await expect(page).toHaveURL(/\/earth\/detail$/);
  await settled(page);
  expect(await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera.distance)).toBe(
    near,
  );
  await choose(page, 'Земля', '/earth/detail');
  if (await open.isVisible()) await expect(open).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Ко всей системе', exact: true }).click();
  await settled(page);
  await page.getByRole('main').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/earth\/detail$/);
  await settled(page);
  // Click the actual projected centre in the shared system, not a store shortcut.
  await page.getByRole('button', { name: 'Система Земля—Луна', exact: true }).click();
  await settled(page);
  await page.waitForTimeout(1100);
  const earth = (await bodies(page)).find((b) => b.id === 'earth')!;
  const canvas = await page.locator('canvas').boundingBox();
  await page.mouse.click(canvas!.x + earth.x, canvas!.y + earth.y);
  await expect(page).toHaveURL(/\/earth\/detail$/);
  await settled(page);
  expect(identity(await bodies(page))).toEqual(first);
  await page.goBack();
  await expect(page).toHaveURL(/\/earth$/);
  await page.reload();
  await expect(page.getByRole('status')).toContainText('Земля и Луна');
});

test('labels avoid each other and overlays without capturing canvas input', async ({ page }) => {
  await ready(page, '/');
  const first = identity(await bodies(page));
  const check = async () => {
    await expect.poll(() => page.locator('.scene-label-layer').count()).toBe(1);
    const result = await page.evaluate(() => {
      const labels = [...document.querySelectorAll<HTMLElement>('[data-body-label]')].filter(
        (e) => getComputedStyle(e).visibility === 'visible',
      );
      const rects = labels.map((e) => e.getBoundingClientRect());
      const status = document.querySelector('[role=status]')!.getBoundingClientRect();
      const footer = document.querySelector('.app-scene-footer')!.getBoundingClientRect();
      const canvas = document.querySelector('canvas')!.getBoundingClientRect();
      const intersect = (a: DOMRect, b: DOMRect) =>
        a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      return {
        count: labels.length,
        overlap: rects.some((r, i) => rects.some((b, j) => i !== j && intersect(r, b))),
        safe: rects.every(
          (r) =>
            !intersect(r, status) &&
            !intersect(r, footer) &&
            r.left >= canvas.left &&
            r.right <= canvas.right &&
            r.top >= canvas.top &&
            r.bottom <= canvas.bottom,
        ),
        pointerFree: labels.every((e) => getComputedStyle(e).pointerEvents === 'none'),
      };
    });
    expect(result.overlap).toBe(false);
    expect(result.safe).toBe(true);
    expect(result.pointerFree).toBe(true);
    return result;
  };
  await expect.poll(async () => (await check()).count).toBeGreaterThanOrEqual(5);
  for (const [name, route, id] of [
    ['Земля', '/earth/detail', 'earth'],
    ['Луна', '/earth/moon', 'moon'],
    ['Солнце', '/sun', 'sun'],
  ]) {
    await choose(page, name!, route!);
    await settled(page);
    await check();
    await expect(page.locator(`[data-body-label=${id}]`)).toBeHidden();
    expect(identity(await bodies(page))).toEqual(first);
  }
  await page.getByRole('button', { name: 'Ко всей системе', exact: true }).click();
  await settled(page);
  await page.setViewportSize({ width: 520, height: 900 });
  await page.waitForTimeout(500);
  await check();
});

test('touch drag and pinch operate on the same persistent world', async ({ page }) => {
  await ready(page, '/earth/detail');
  const first = identity(await bodies(page));
  const canvas = await page.locator('canvas').boundingBox();
  const top = await page.getByRole('status').boundingBox(),
    bottom = await page.locator('.app-scene-footer').boundingBox();
  const x = canvas!.x + canvas!.width / 2,
    y = (top!.y + top!.height + bottom!.y) / 2;
  const initial = await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().view.azimuth);
  const session = await page.context().newCDPSession(page);
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    touchPoints: Array<{ x: number; y: number; id: number }>,
  ) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [{ x, y, id: 0 }]);
  await touch('touchMove', [{ x: x + 50, y: y - 20, id: 0 }]);
  await touch('touchEnd', []);
  await expect
    .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().view.azimuth))
    .not.toBe(initial);
  const d = await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera.distance);
  await touch('touchStart', [
    { x: x - 30, y, id: 0 },
    { x: x + 30, y, id: 1 },
  ]);
  await touch('touchMove', [
    { x: x - 50, y, id: 0 },
    { x: x + 50, y, id: 1 },
  ]);
  await touch('touchEnd', []);
  await expect
    .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera.distance))
    .toBeLessThan(d);
  expect(identity(await bodies(page))).toEqual(first);
  await session.detach();
});

test('normal-motion orbits advance and the pause freezes scientific positions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/earth/detail');
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /moon/);
  await settled(page);
  const first = (await bodies(page)).find((b) => b.id === 'moon')!.world;
  await expect.poll(async () => (await bodies(page)).find((b) => b.id === 'moon')!.world).not.toEqual(first);
  await page.getByRole('button', { name: 'Пауза орбит', exact: true }).click();
  await page.waitForTimeout(1100);
  const paused = identity(await bodies(page));
  await page.waitForTimeout(1300);
  expect(identity(await bodies(page))).toEqual(paused);
});

test('a failed 4K upgrade retains a sourced Earth map and live scene', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/earth-high.webp', (route) => route.fulfill({ status: 404, body: 'Missing upgrade' }));
  await ready(page, '/earth/detail');
  await expect
    .poll(
      () =>
        page.locator('canvas').evaluate((c) => {
          const list = JSON.parse((c as HTMLCanvasElement).dataset.surfaces!) as Array<{
            id: string;
            mapped: boolean;
            width: number;
          }>;
          const earth = list.find((s) => s.id === 'earth');
          return earth?.mapped ? earth.width : 0;
        }),
      { timeout: 15000 },
    )
    .toBe(2048);
  expect((await bodies(page)).map((b) => b.id).sort()).toEqual(expectedIds);
  expect(errors).toEqual([]);
});
async function ready(page: Page, route = '/') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(route);
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /moon/);
  await settled(page);
}
async function settled(page: Page) {
  await expect
    .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().autoFrame))
    .toBe(false);
  await expect
    .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().isTransitioning))
    .toBe(false);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const scene = document.querySelector('.app-scene')!.getBoundingClientRect();
        const footer = document.querySelector('.app-scene-footer')!.getBoundingClientRect();
        return (
          Math.abs(
            window.__quasariumQA.useEngineStore.getState().insets.bottom - (scene.bottom - footer.top),
          ) < 1
        );
      }),
    )
    .toBe(true);
}
async function bodies(page: Page): Promise<Body[]> {
  return page
    .locator('canvas')
    .evaluate((c) => JSON.parse((c as HTMLCanvasElement).dataset.bodies!) as Body[]);
}
const identity = (list: Body[]) => list.map((b) => [b.id, b.uuid, b.world, b.radius]);
async function choose(page: Page, name: string, route: string) {
  const open = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await open.isVisible()) await open.click();
  await page
    .getByRole('navigation', { name: 'Навигация по объектам' })
    .getByRole('button', { name, exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`${route.replaceAll('/', '\\/')}$`));
  await settled(page);
}
async function aim(page: Page) {
  const c = await page.locator('canvas').boundingBox(),
    top = await page.getByRole('status').boundingBox(),
    bottom = await page.locator('.app-scene-footer').boundingBox();
  await page.mouse.move(c!.x + c!.width / 2, (top!.y + top!.height + bottom!.y) / 2);
}
test('all catalogue bodies are active and adapted scale is disclosed', async ({ page }) => {
  await ready(page);
  expect((await bodies(page)).map((b) => b.id).sort()).toEqual(expectedIds);
  await expect(page.locator('.app-scene-honesty')).toContainText('не в реальном масштабе');
  const open = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await open.isVisible()) await open.click();
  await expect(
    page
      .getByRole('navigation', { name: 'Навигация по объектам' })
      .getByRole('button', { name: 'Юпитер', exact: true }),
  ).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Найти объект' }).fill('Europa');
  await expect(page.getByRole('list', { name: 'Результаты поиска' }).getByRole('button')).toHaveCount(1);
});
test('all world positions radii and instances persist through every view', async ({ page }) => {
  await ready(page);
  const first = identity(await bodies(page));
  for (const [name, route] of [
    ['Земля', '/earth/detail'],
    ['Луна', '/earth/moon'],
    ['Солнце', '/sun'],
  ] as const) {
    await choose(page, name, route);
    await page.waitForTimeout(1100);
    expect(identity(await bodies(page))).toEqual(first);
  }
  await page.getByRole('button', { name: 'Ко всей системе', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(identity(await bodies(page))).toEqual(first);
});
test('wheel moves the camera continuously without rescaling bodies', async ({ page }) => {
  await ready(page, '/earth/detail');
  const first = identity(await bodies(page));
  const start = await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera.distance);
  await aim(page);
  await page.mouse.wheel(0, -120);
  await expect
    .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera.distance))
    .toBeLessThan(start);
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(80);
  }
  const near = await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera.distance);
  expect(near).toBeGreaterThanOrEqual(1.5);
  await page.waitForTimeout(1100);
  expect(identity(await bodies(page))).toEqual(first);
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(80);
  }
  await expect
    .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().camera.distance))
    .toBeGreaterThan(near);
});
test('LOD changes while the sourced Moon map and instance remain intact', async ({ page }) => {
  await ready(page, '/earth/moon');
  await expect(page.locator('canvas')).toHaveAttribute('data-surfaces', /"mapOffset":0.25/);
  await expect.poll(async () => (await bodies(page)).find((b) => b.id === 'moon')?.lod).not.toBe('low');
  await expect(page.getByRole('slider', { name: 'Поворот карты' })).toHaveCount(0);
  const uuid = (await bodies(page)).find((b) => b.id === 'moon')!.uuid;
  await page.getByRole('button', { name: 'Ко всей системе', exact: true }).click();
  await expect.poll(async () => (await bodies(page)).find((b) => b.id === 'moon')?.lod).toBe('low');
  expect((await bodies(page)).find((b) => b.id === 'moon')!.uuid).toBe(uuid);
});
test('drag reset and native Ctrl wheel preserve navigation', async ({ page }) => {
  await ready(page, '/earth/detail');
  const c = await page.locator('canvas').boundingBox(),
    before = await page.locator('canvas').getAttribute('data-camera');
  await aim(page);
  await page.mouse.down();
  await page.mouse.move(c!.x + c!.width / 2 + 60, c!.y + c!.height / 2 - 30, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => page.locator('canvas').getAttribute('data-camera')).not.toBe(before);
  await expect(page).toHaveURL(/\/earth\/detail$/);
  expect(
    await page.locator('canvas').evaluate((c) => {
      const e = new WheelEvent('wheel', { deltaY: 120, ctrlKey: true, cancelable: true });
      c.dispatchEvent(e);
      return !e.defaultPrevented;
    }),
  ).toBe(true);
  await page.getByRole('button', { name: 'Сбросить ракурс', exact: true }).click();
  await expect(page).toHaveURL(/\/earth\/detail$/);
});
test('Back reload and new moon deep links retain the permanent catalogue world', async ({ page }) => {
  await ready(page, '/earth/detail');
  await choose(page, 'Луна', '/earth/moon');
  await page.goBack();
  await expect(page).toHaveURL(/\/earth\/detail$/);
  await page.reload();
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /moon/);
  await page.goto('/jupiter/europa');
  await expect(page).toHaveURL(/\/jupiter\/europa$/);
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /moon/);
  expect((await bodies(page)).map((b) => b.id).sort()).toEqual(expectedIds);
});
test('scientific cards keyboard and pause work for the three active bodies', async ({ page }) => {
  await ready(page, '/earth/moon');
  const card = page.getByRole('button', { name: 'Карточка', exact: true });
  if (await card.isVisible()) await card.click();
  const panel = page.getByRole('complementary', { name: 'Карточка объекта' });
  await expect(panel.getByRole('heading', { name: 'Луна', exact: true })).toBeVisible();
  await expect(panel).toContainText('Источники');
  if (await card.isVisible())
    await page.getByRole('button', { name: 'Закрыть карточку', exact: true }).click();
  await page.getByRole('button', { name: 'Пауза орбит', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Продолжить орбиты' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('main', { name: 'Сцена атласа' }).focus();
  await page.keyboard.press('ArrowRight');
  expect(expectedIds).toContain(
    await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().hoveredId),
  );
  await page.keyboard.press('Home');
  await expect(page).toHaveURL(/\/$/);
});
