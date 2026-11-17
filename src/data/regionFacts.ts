import { OUTER_REGION_SOURCES } from './structures';

/**
 * Reader facts for regions that are not single bodies. Each text paraphrases
 * the NASA Science page in `source`; `evidence` is the exact English fragment
 * of the pinned snapshot, checked by src/tests/unit/outer-regions.test.ts.
 */
export interface RegionFact {
  text: string;
  evidence: string;
  snapshot: string;
}
export interface Region {
  id: 'kuiper' | 'heliosphere' | 'oort';
  name: string;
  source: string;
  facts: RegionFact[];
}

export const REGIONS: readonly Region[] = [
  {
    id: 'kuiper',
    name: 'Пояс Койпера',
    source: OUTER_REGION_SOURCES.kuiper,
    facts: [
      {
        text: 'Огромный «бублик» из ледяных тел за орбитой Нептуна: примерно от 30 до 50 а. е. от Солнца.',
        evidence: 'doughnut-shaped region of icy bodies extending far beyond the orbit of Neptune',
        snapshot: 'kuiper-belt.txt',
      },
      {
        text: 'Там миллионы ледяных объектов, и сотни тысяч из них шире 100 км. Плутон — один из самых крупных.',
        evidence: 'including hundreds of thousands that are larger than 60 miles (100 kilometers) wide',
        snapshot: 'kuiper-belt.txt',
      },
    ],
  },
  {
    id: 'heliosphere',
    name: 'Гелиосфера',
    source: OUTER_REGION_SOURCES.heliosphere,
    facts: [
      {
        text: 'Пузырь, который выдувает солнечный ветер — поток частиц от Солнца со скоростью около 400 км/с.',
        evidence: 'flowing away from the Sun at about a million miles per hour (400 kilometers per second)',
        snapshot: 'oort-cloud.txt',
      },
      {
        text: 'За его границу уже вылетели два зонда; «Вояджер-2» стал вторым — 10 декабря 2018 года.',
        evidence: "NASA's Voyager 2 is the second spacecraft to enter interstellar space. On Dec. 10, 2018",
        snapshot: 'voyager-2.txt',
      },
    ],
  },
  {
    id: 'oort',
    name: 'Облако Оорта',
    source: OUTER_REGION_SOURCES.oort,
    facts: [
      {
        text: 'Далёкая сфера ледяных тел на расстоянии от 5 000 до 100 000 а. е. — дальше всех планет в тысячи раз.',
        evidence: 'occupies space at a distance between 5,000 and 100,000 astronomical units',
        snapshot: 'oort-cloud.txt',
      },
      {
        text: 'Там могут быть сотни миллиардов или даже триллионы ледяных тел. Оттуда прилетают долгопериодические кометы.',
        evidence: 'There may be hundreds of billions, even trillions, of icy bodies in the Oort Cloud',
        snapshot: 'oort-cloud.txt',
      },
    ],
  },
];
