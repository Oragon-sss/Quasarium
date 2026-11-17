/**
 * Sagittarius A*, the supermassive black hole at the centre of the Milky Way.
 * Prepared for future sections (owner request 2026-11-17, ADR-0011); it is not
 * part of the Solar System atlas scene. Every value and fact is pinned to an
 * exact fragment of a stored page in data/raw-snapshots/p1-12-sgr-a-2026-11-17,
 * checked by src/tests/unit/sgr-a-star.test.ts.
 */
export const SGR_A_SNAPSHOT_ROOT = 'data/raw-snapshots/p1-12-sgr-a-2026-11-17';

export interface PinnedFact {
  text: string;
  evidence: readonly string[];
  snapshot: string;
  url: string;
  source: string;
}

const ESO = {
  url: 'https://www.eso.org/public/news/eso2208-eht-mw/',
  source: 'ESO (eso2208)',
  snapshot: 'eso2208.txt',
};
const NASA = {
  url: 'https://science.nasa.gov/universe/black-holes/',
  source: 'NASA Science',
  snapshot: 'nasa-black-holes.txt',
};
const CHANDRA = {
  url: 'https://chandra.harvard.edu/photo/2022/sgra/',
  source: 'NASA Chandra X-ray Center',
  snapshot: 'chandra-sgra.txt',
};

export const SGR_A_STAR = {
  id: 'sgr-a-star',
  names: { ru: 'Стрелец A*', en: 'Sagittarius A*' },
  /** Rounded value as ESO states it: "four million times more massive than our Sun". */
  massSolar: 4.0e6,
  /** "about 27 000 light-years away from Earth". */
  distanceLy: 27_000,
  provenance: [
    { field: 'massSolar', evidence: ['four million times more massive than our Sun'], ...ESO },
    { field: 'distanceLy', evidence: ['about 27 000 light-years away from Earth'], ...ESO },
  ],
} as const;

export const SGR_A_FACTS: readonly PinnedFact[] = [
  {
    text: 'Стрелец A* — сверхмассивная чёрная дыра в самом центре нашей Галактики, Млечного Пути.',
    evidence: ['the first image of the supermassive black hole at the centre of our own Milky Way galaxy'],
    ...ESO,
  },
  {
    text: 'Она тяжелее Солнца примерно в 4 миллиона раз.',
    evidence: ['four million times more massive than our Sun'],
    ...ESO,
  },
  {
    text: 'До неё около 27 000 световых лет, поэтому на небе она кажется размером с бублик, лежащий на Луне.',
    evidence: [
      'about 27 000 light-years away from Earth, it appears to us to have about the same size in the sky as a doughnut on the Moon',
    ],
    ...ESO,
  },
  {
    text: 'Её первый снимок показали 12 мая 2022 года: восемь радиообсерваторий по всей Земле работали как один телескоп размером с планету.',
    evidence: ['eight existing radio observatories across the planet'],
    ...ESO,
  },
  {
    text: 'Снимок собран из наблюдений апреля 2017 года.',
    evidence: ['Sagittarius A* :: May 12, 2022', 'The image is based on data obtained in April 2017'],
    ...CHANDRA,
  },
  {
    text: 'У горизонта событий гравитация так сильна, что вырваться не может ничто — даже свет.',
    evidence: ['gravity just beneath its surface, the event horizon, is strong enough that nothing'],
    ...NASA,
  },
  {
    text: 'Гравитация изгибает свет диска раскалённого газа, и дальняя часть диска видна над и под чёрной дырой.',
    evidence: [
      'surrounded by a swirling accretion disk of hot gas',
      'bends light from the far side of the disk',
    ],
    ...NASA,
  },
  {
    text: 'По движению звёзд вокруг неё учёные доказали, что в центре Галактики чёрная дыра, — за это дали Нобелевскую премию 2020 года.',
    evidence: [
      'Astronomers tracked the orbits of several stars near the center of the Milky Way to prove it houses a supermassive black hole',
      'won the 2020 Nobel Prize.',
    ],
    ...NASA,
  },
];

/** IAU 2015 Resolution B3 nominal solar mass parameter GM☉, m³ s⁻². */
export const GM_SUN = 1.3271244e20;
/** Speed of light, m s⁻¹ (exact, SI). */
export const SPEED_OF_LIGHT = 299_792_458;

/** Schwarzschild radius r_s = 2GM/c² in kilometres (non-rotating black hole). */
export function schwarzschildRadiusKm(massSolar: number): number {
  return (2 * GM_SUN * massSolar) / SPEED_OF_LIGHT ** 2 / 1000;
}
