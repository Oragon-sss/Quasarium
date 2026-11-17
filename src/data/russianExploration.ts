/**
 * Russian contribution to exploring the atlas bodies, for the card section
 * «Как изучали: вклад России». Each text paraphrases a page of ИКИ РАН (Space
 * Research Institute of the Russian Academy of Sciences); `evidence` lists exact
 * fragments of the pinned snapshot in data/raw-snapshots/p1-09-iki-2026-11-17,
 * checked by src/tests/unit/russian-exploration.test.ts.
 *
 * The Roscosmos site was unreachable on 2026-11-17 (bot challenge, then 504),
 * so it is not cited yet.
 */
export interface ExplorationItem {
  bodyId: string;
  mission: string;
  text: string;
  evidence: readonly string[];
  snapshot: string;
  url: string;
}

const IKI = 'https://iki.cosmos.ru/research/missions/';
export const IKI_SNAPSHOT_ROOT = 'data/raw-snapshots/p1-09-iki-2026-11-17';
export const IKI_PUBLISHER = 'ИКИ РАН';

export const RUSSIAN_EXPLORATION: readonly ExplorationItem[] = [
  {
    bodyId: 'mercury',
    mission: 'БепиКоломбо',
    text: 'К Меркурию летит европейско-японский аппарат «БепиКоломбо»; четыре его прибора созданы при участии Института космических исследований РАН.',
    evidence: [
      'четыре прибора в составе научной аппаратуры создаются при участии или полностью в Институте космических исследований РАН',
    ],
    snapshot: 'bepikolombo.txt',
    url: IKI + 'bepikolombo',
  },
  {
    bodyId: 'venus',
    mission: 'Венера-4',
    text: 'Советская станция «Венера-4», запущенная в 1967 году, впервые изучила атмосферу Венеры прямо на месте.',
    evidence: ['12 июня 1967 г.', 'Она провела первое прямое изучение атмосферы Венеры'],
    snapshot: 'venera-4.txt',
    url: IKI + 'venera-4',
  },
  {
    bodyId: 'venus',
    mission: 'Венера-Экспресс',
    text: 'Российские учёные помогали создавать два научных прибора европейского аппарата «Венера-Экспресс».',
    evidence: [
      'Российские ученые принимали участие в разработке, изготовлении и испытаниях двух научных приборов орбитального аппарата',
    ],
    snapshot: 'venera-ekspress.txt',
    url: IKI + 'venera-ekspress',
  },
  {
    bodyId: 'venus',
    mission: 'Венера-Д',
    text: 'Готовится российская миссия «Венера-Д»: в облаках Венеры должны плавать два аэростата на высоте 54 и 56 км.',
    evidence: ['плавающих на высоте 54 и 56 км'],
    snapshot: 'venera-d.txt',
    url: IKI + 'venera-d',
  },
  {
    bodyId: 'moon',
    mission: 'Луна-25',
    text: 'В 2023 году российская станция «Луна-25» вышла на орбиту вокруг Луны, но перед посадкой произошла нештатная ситуация.',
    evidence: ['16.08.2023 вышел на орбиту искусственного спутника Луны', 'произошла нештатная ситуация'],
    snapshot: 'luna-25.txt',
    url: IKI + 'luna-25',
  },
  {
    bodyId: 'moon',
    mission: 'ЛЕНД',
    text: 'Российский прибор ЛЕНД на американском аппарате LRO нашёл, где у полюсов Луны прячется водяной лёд.',
    evidence: [
      'Карта массовой концентрации водяного льда',
      'российский эксперимент в программе научных исследований с борта межпланетного аппарата NASA',
    ],
    snapshot: 'lend.txt',
    url: IKI + 'lend',
  },
  {
    bodyId: 'moon',
    mission: 'Луна-26',
    text: 'Будущая станция «Луна-26» будет снимать Луну с орбиты и искать в её грунте воду и лёд.',
    evidence: ['исследовать содержание летучих соединений (воды/льда) в грунте'],
    snapshot: 'luna-26.txt',
    url: IKI + 'luna-26',
  },
  {
    bodyId: 'mars',
    mission: 'ДАН',
    text: 'Российский прибор ДАН на марсоходе «Кьюриосити» больше 10 лет измерял, сколько воды в марсианском грунте.',
    evidence: ['с помощью российского прибора ДАН', 'за 10 лет измерений'],
    snapshot: 'dan-curiosity.txt',
    url: IKI + 'dan-curiosity',
  },
  {
    bodyId: 'mars',
    mission: 'ХЕНД',
    text: 'Российский детектор ХЕНД с орбиты Марса составляет карты мест, где в грунте есть водяной лёд.',
    evidence: ['картографировать водосодержащие области на поверхности Марса'],
    snapshot: 'hend.txt',
    url: IKI + 'hend',
  },
  {
    bodyId: 'mars',
    mission: 'ЭкзоМарс',
    text: '«ЭкзоМарс» — совместный российско-европейский проект по изучению Марса; его первый этап начался в 2016 году.',
    evidence: [
      'совместный российско-европейский проект по исследованию Марса',
      'Реализация первого этапа проекта успешно началась в 2016 г.',
    ],
    snapshot: 'exomars.txt',
    url: IKI + 'exomars',
  },
];

export function explorationFor(bodyId: string): ExplorationItem[] {
  return RUSSIAN_EXPLORATION.filter((item) => item.bodyId === bodyId);
}
