export interface SurfaceMap {
  name: string;
  source: string;
  credit: string;
  license: string;
  licenseUrl: string;
  description: string;
  /** Texture-only educational framing, in turns; never an ephemeris angle. */
  uvOffset?: number;
}
const opal = {
  credit: 'NASA/ESA HST · OPAL (Amy Simon) · STScI/AURA',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};
export const surfaceMaps: Readonly<Record<string, SurfaceMap>> = {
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
    description: 'MODIS, январь 2004. Мозаика без облаков, океан с условной заливкой. Не текущая погода.',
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
