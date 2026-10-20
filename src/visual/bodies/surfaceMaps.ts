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
}
const opal = {
  credit: 'NASA/ESA HST · OPAL (Amy Simon) · STScI/AURA',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};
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
};

export function surfaceUrl(id: string, tier: string): string {
  return `/assets/surfaces/${id}-${tier}.webp`;
}
