export interface SurfaceMap {
  name: string;
  source: string;
  credit: string;
  license: string;
  licenseUrl: string;
  description: string;
}
const opal = {
  credit: 'NASA/ESA HST · OPAL (Amy Simon) · STScI/AURA',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};
export const surfaceMaps: Readonly<Record<string, SurfaceMap>> = {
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
