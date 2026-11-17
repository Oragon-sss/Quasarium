export interface SurfaceMap {
  name: string;
  source: string;
  credit: string;
  license: string;
  licenseUrl: string;
  description: string;
  /** Texture-only educational framing, in turns; never an ephemeris angle. */
  uvOffset?: number;
  /** Preserve monochrome measurements, including the educational rim light. */
  monochrome?: boolean;
  /**
   * Colour a monochrome mosaic with the body's palette from colour images:
   * brightness stays measured, the hue is a disclosed approximation.
   */
  tint?: boolean;
  /**
   * Latitudes (degrees) where a ragged, smeared imaging edge hands over to the
   * disclosed model: fully observed north of the first, model south of the second.
   * Measured from the stored map's row coverage.
   */
  southFade?: [number, number];
}
const opal = {
  credit: 'NASA/ESA HST · OPAL (Amy Simon) · STScI/AURA',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};
const usgs = {
  license: 'USGS · с указанием авторов',
  licenseUrl: 'https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits',
};
/** Common tail for maps reduced from very large mosaics (P3, 2026-11-17). */
const REDUCED_NOTE =
  ' В проекте хранится уменьшенная копия 4096 px; хеш оригинала записан. Чёрные области без съёмки закрашены условным цветом модели.';
export const surfaceMaps: Readonly<Record<string, SurfaceMap>> = {
  sun: {
    name: 'STEREO / SDO · УФ 304 Å',
    source: 'https://svs.gsfc.nasa.gov/3851/',
    credit: 'NASA/GSFC Scientific Visualization Studio · Tom Bridgman · STEREO / SDO',
    license: 'NASA Media Guidelines',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    description:
      'Историческая круговая мозаика 2011 года, 304 Å: хромосфера в крайнем ультрафиолете, условные цвета — не видимая фотосфера и не текущая активность. Полярные пробелы дополнены источником из предыдущего момента. Для визуализации, не измерений. Корона, протуберанцы и движение — учебная модель.',
  },
  europa: {
    name: 'Voyager–Galileo · USGS 500 м',
    source: 'https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m',
    credit: 'USGS · Tammy Becker и соавторы · NASA Voyager / Galileo SSI',
    license: 'USGS · без ограничений использования',
    licenseUrl: 'https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits',
    description:
      'Монохромная мозаика Voyager–Galileo, яркость нормализована USGS. Детализация неодинакова; южнее 83° ю. ш. нет данных, высокие широты малодетальны. Пробелы не дорисованы, рельеф не моделируется. Север сверху, центр — 180° западной долготы; карта не отражена.',
    uvOffset: 0.25,
    monochrome: true,
  },
  titan: {
    name: 'Cassini ISS · поверхность в ИК 938 нм',
    source: 'https://astrogeology.usgs.gov/search/map/titan_cassini_iss_global_mosaic_4005m',
    credit: 'NASA/JPL-Caltech/Space Science Institute · Cassini ISS Team · USGS',
    license: 'USGS · с указанием авторов',
    licenseUrl: 'https://astrogeology.usgs.gov/search/map/titan_cassini_iss_global_mosaic_4005m',
    description:
      'Поверхность в инфракрасном диапазоне, не видимые облака и не радар. Монохромная мозаика 2015 года: наблюдения до 7 апреля 2014, 938 нм; атмосферная дымка обработана источником. Около 3–5% покрытия отсутствует: серая область — нет данных, не ровная поверхность. Топографических теней нет; рельеф не моделируется. Север сверху, центр — 180° западной долготы; карта не отражена.',
    uvOffset: 0.25,
    monochrome: true,
  },
  moon: {
    name: 'LRO · NASA CGI Moon Kit 2019',
    source: 'https://svs.gsfc.nasa.gov/4720/',
    credit: 'NASA Scientific Visualization Studio · Ernie Wright · LROC/ASU · LOLA',
    license: 'NASA Media Guidelines',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    description:
      'Карта для визуализации на основе LRO, не для научных измерений. Цвета обработаны; полюса дополнены альбедо LOLA, небольшие пробелы восстановлены NASA. Центр исходника — 0° долготы; север сверху. Рельеф не моделируется.',
    // SphereGeometry faces the +Z camera at u=.25; the map's near-side
    // central meridian is u=.5. Keep north up and do not mirror the source.
    uvOffset: 0.25,
  },
  earth: {
    name: 'Blue Marble Next Generation',
    source: 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/',
    credit: 'NASA Earth Observatory · Reto Stöckli',
    license: 'NASA Media Guidelines',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    description:
      'MODIS, январь 2004. Мозаика без облаков, океан с условной заливкой. Исходная карта не изменена. Блик воды, дымка, освещение и тени облаков — приближённая визуальная модель, не измерения. Водоёмы определены картографической маской Natural Earth, а не цветом фотографии; берег обобщён, не текущий уровень воды. Облака NASA Blue Marble 2002 (Reto Stöckli / Robert Simmon) — историческая мозаика, не текущая погода. В высоких полярных широтах полосатое заполнение источника заменено плавной художественной моделью облаков; высота слоёв визуально увеличена.',
  },
  'earth-clouds': {
    name: 'Blue Marble 2002 · облака',
    source:
      'https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/',
    credit: 'NASA/GSFC · Reto Stöckli · Robert Simmon · MODIS teams',
    license: 'NASA Media Guidelines',
    licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    description:
      'Историческая мозаика облаков: два дня видимых наблюдений и ИК-заполнение полюсов. Яркость используется как условная прозрачность, не измеренная высота; не текущая погода.',
  },
  'earth-water': {
    name: 'Natural Earth · маска водоёмов',
    source: 'https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/',
    credit: 'Made with Natural Earth · NACIS · Natural Earth contributors',
    license: 'Public domain',
    licenseUrl: 'https://www.naturalearthdata.com/about/terms-of-use/',
    description:
      'Обобщённые контуры суши и озёр масштаба 1:10 млн, WGS84. Маска отражения воды, не цвет воды, батиметрия, текущий берег или карта льда.',
  },
  jupiter: {
    ...opal,
    name: 'Hubble OPAL · ноябрь 2024',
    source: 'https://archive.stsci.edu/hlsp/opal/opal-jupiter-cycle-31',
    description:
      'Мозаика облачного слоя Hubble: F395N/F467M/F658N. Это атмосфера, не твёрдая поверхность; цвета составлены из фильтров.',
  },
  saturn: {
    ...opal,
    name: 'Hubble OPAL · август 2025',
    source: 'https://archive.stsci.edu/hlsp/opal/opal-saturn-cycle-32',
    description:
      'Мозаика атмосферы Hubble: F395N/F502N/F631N. Пробелы наблюдений сохранены. Кольца пока художественные.',
  },
  mars: {
    name: 'Viking · цветная мозаика MDIM 2.1',
    source: 'https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m',
    credit: 'USGS Astrogeology · NASA Ames · NASA Viking · уменьшение 1 км — Wikimedia Commons',
    license: 'Общественное достояние',
    licenseUrl: 'https://commons.wikimedia.org/wiki/File:Mars_Viking_MDIM21_ClrMosaic_1km.jpg',
    description:
      'Мозаика снимков орбитальных аппаратов Viking, раскрашенная по их цветным фильтрам. Это сборка из тысяч кадров разных сезонов, а не одна фотография; пыль и полярные шапки показаны на разные даты.' +
      REDUCED_NOTE,
    uvOffset: 0.25,
  },
  mercury: {
    ...usgs,
    name: 'MESSENGER · мозаика MDIS',
    source: 'https://astrogeology.usgs.gov/search/map/mercury_messenger_global_mosaic_enhanced_color_665m',
    credit: 'NASA · JHUAPL · Carnegie Institution · MESSENGER MDIS · USGS Astrogeology',
    description:
      'Глобальная мозаика зонда MESSENGER. Исходник — «усиленные цвета» для учёных; здесь оставлена только яркость, потому что глазу Меркурий кажется почти серым.' +
      REDUCED_NOTE,
    uvOffset: 0.25,
    monochrome: true,
  },
  io: {
    ...usgs,
    name: 'Galileo и Voyager · цветная мозаика',
    source: 'https://astrogeology.usgs.gov/search/map/io_galileo_ssi_voyager_global_mosaic_color_merge_1km',
    credit: 'NASA Galileo SSI · Voyager · USGS Astrogeology',
    description:
      'Цветная мозаика снимков Galileo и Voyager, близкая к видимому цвету. Детализация разная; вулканы Ио меняются, это не вид на сегодня.' +
      REDUCED_NOTE,
    uvOffset: 0.25,
  },
  ganymede: {
    ...usgs,
    name: 'Voyager–Galileo · мозаика 1 км',
    source: 'https://astrogeology.usgs.gov/search/map/ganymede_voyager_galileo_ssi_global_mosaic_1km',
    credit: 'NASA Voyager · Galileo SSI · USGS Astrogeology',
    description: 'Чёрно-белая мозаика Voyager и Galileo; детализация неодинакова.' + REDUCED_NOTE,
    uvOffset: 0.25,
    monochrome: true,
  },
  callisto: {
    ...usgs,
    name: 'Voyager–Galileo · мозаика 1 км',
    source: 'https://astrogeology.usgs.gov/search/map/callisto_voyager_galileo_ssi_global_mosaic_1km',
    credit: 'NASA Voyager · Galileo SSI · USGS Astrogeology',
    description: 'Чёрно-белая мозаика Voyager и Galileo; часть поверхности не снята.' + REDUCED_NOTE,
    uvOffset: 0.25,
    monochrome: true,
  },
  enceladus: {
    ...usgs,
    name: 'Cassini ISS · мозаика 110 м',
    source: 'https://astrogeology.usgs.gov/search/map/enceladus_cassini_iss_global_mosaic_110m',
    credit: 'NASA/JPL-Caltech/Space Science Institute · Cassini ISS · USGS Astrogeology',
    description: 'Чёрно-белая мозаика камеры Cassini. Гейзеры на карте не показаны.' + REDUCED_NOTE,
    uvOffset: 0.25,
    monochrome: true,
  },
  tethys: {
    ...usgs,
    name: 'Cassini ISS · мозаика 293 м',
    source: 'https://astrogeology.usgs.gov/search/map/tethys_cassini_iss_global_mosaic_293m',
    credit: 'NASA/JPL-Caltech/Space Science Institute · Cassini ISS · USGS Astrogeology',
    description: 'Чёрно-белая мозаика камеры Cassini.' + REDUCED_NOTE,
    uvOffset: 0.25,
    monochrome: true,
  },
  dione: {
    ...usgs,
    name: 'Cassini–Voyager · мозаика 154 м',
    source: 'https://astrogeology.usgs.gov/search/map/dione_cassini_voyager_global_mosaic_154m',
    credit: 'NASA/JPL-Caltech/Space Science Institute · Cassini ISS · Voyager · USGS Astrogeology',
    description: 'Чёрно-белая мозаика Cassini, дополненная снимками Voyager.' + REDUCED_NOTE,
    uvOffset: 0.25,
    monochrome: true,
  },
  iapetus: {
    ...usgs,
    name: 'Cassini–Voyager · мозаика 783 м',
    source: 'https://astrogeology.usgs.gov/search/map/iapetus_cassini_voyager_global_mosaic_803m',
    credit: 'NASA/JPL-Caltech/Space Science Institute · Cassini ISS · Voyager · USGS Astrogeology',
    description:
      'Чёрно-белая мозаика Cassini, полюса дополнены Voyager. Яркость в исходнике выровнена, поэтому знаменитая тёмная половина Япета здесь почти не видна.' +
      REDUCED_NOTE,
    uvOffset: 0.25,
    monochrome: true,
  },
  triton: {
    ...usgs,
    name: 'Voyager 2 · цветная мозаика',
    source: 'https://astrogeology.usgs.gov/search/map/triton_voyager_2_global_color_mosaic_600m',
    credit: 'NASA/JPL · Voyager 2 · USGS Astrogeology',
    description:
      'Цветная мозаика Voyager 2 (1989). Зонд видел только часть Тритона; неснятая область в исходнике заполнена составителями карты.' +
      REDUCED_NOTE,
    uvOffset: 0.25,
  },
  pluto: {
    ...usgs,
    name: 'New Horizons · мозаика 2017',
    source: 'https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_mosaic_300m',
    credit: 'NASA · JHUAPL · SwRI · New Horizons · USGS Astrogeology',
    description:
      'Мозаика пролёта New Horizons в 2015 году; светлое «сердце» — равнина Спутника. Яркость настоящая, а оттенок добавлен по цветным снимкам New Horizons. Южная часть Плутона тогда была в полярной ночи и не снята, а снимки у края размыты: южнее 17° ю. ш. нарисована модель с мягким переходом.' +
      REDUCED_NOTE,
    uvOffset: 0.25,
    monochrome: true,
    tint: true,
    southFade: [-17, -31],
  },
  'pluto-iau-1': {
    ...usgs,
    name: 'New Horizons · мозаика 2017',
    source: 'https://astrogeology.usgs.gov/search/map/charon_new_horizons_lorri_mvic_global_mosaic_300m',
    credit: 'NASA · JHUAPL · SwRI · New Horizons · USGS Astrogeology',
    description:
      'Мозаика пролёта New Horizons в 2015 году. Южная часть Харона тогда была в тени и не снята: там нарисована модель с мягким переходом.' +
      REDUCED_NOTE,
    uvOffset: 0.25,
    monochrome: true,
    southFade: [-12, -30],
  },
  phobos: {
    ...usgs,
    name: 'Viking · мозаика DLR',
    source: 'https://astrogeology.usgs.gov/search/map/phobos_viking_global_mosaic_40ppd',
    credit: 'DLR · NASA Viking · USGS Astrogeology',
    description:
      'Чёрно-белая мозаика Viking. Фобос на самом деле неправильной формы, как картофелина; здесь карта натянута на шар.' +
      REDUCED_NOTE,
    uvOffset: 0.25,
    monochrome: true,
  },
};

/**
 * Maps exist for Titan (938 nm infrared surface) but the atlas plan asks for
 * the visible haze by default, so Titan's map stays stored, not active.
 */
const STORED_ONLY_MAPS = new Set(['sun', 'titan']);
const LAYER_MAPS = new Set(['earth-clouds', 'earth-water']);

/** Bodies whose continuous-scene material samples an observed global map. */
export function hasActiveMap(id: string): boolean {
  return Boolean(surfaceMaps[id]) && !STORED_ONLY_MAPS.has(id) && !LAYER_MAPS.has(id);
}

export function surfaceUrl(id: string, tier: string): string {
  return `/assets/surfaces/${id}-${tier}.webp`;
}
