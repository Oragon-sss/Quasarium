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
  id: 'kuiper';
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
];
