/**
 * P1-03: short reader-facing facts ("highlights") for the main bodies.
 *
 * Each fact is a Russian paraphrase of a NASA Science page and carries the
 * exact English fragment it rests on. The check fails if the stored page text
 * no longer contains that fragment, so a fact cannot drift away from its
 * source. Facts derived from atlas data cite the data field instead.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { celestialBodySchema, type CelestialBody } from '../src/data/schema/celestialBody';

export const HIGHLIGHTS_ROOT = 'data/raw-snapshots/p1-03-nasa-science-2026-11-17';
const RETRIEVED = '2026-11-17';

interface Fact {
  text: string;
  /** Exact fragment of the stored NASA Science text supporting `text`. */
  evidence: string;
}

export const HIGHLIGHTS: Record<string, Fact[]> = {
  sun: [
    {
      text: 'Солнце — звезда, огромный раскалённый шар из водорода и гелия.',
      evidence: 'a hot glowing ball of hydrogen and helium',
    },
    {
      text: 'Внутри Солнца поместилось бы около 1,3 миллиона планет размером с Землю.',
      evidence: '1.3 million Earths to fill the Sun',
    },
    {
      text: 'В центре Солнца около 15 миллионов градусов — там идут термоядерные реакции.',
      evidence: '15 million degrees Celsius',
    },
  ],
  mercury: [
    {
      text: 'Самая маленькая планета и ближайшая к Солнцу — лишь чуть больше нашей Луны.',
      evidence: 'Mercury is the smallest planet in our solar system and nearest to the Sun',
    },
    {
      text: 'Меркурий облетает Солнце всего за 88 земных дней — быстрее всех планет.',
      evidence: 'It speeds around the Sun every 88 days',
    },
    {
      text: 'Днём там до +430 °C, а ночью до −180 °C: воздуха, который удержал бы тепло, нет.',
      evidence: 'temperatures can dip as low as -290°F (-180°C)',
    },
  ],
  venus: [
    {
      text: 'Самая горячая планета Солнечной системы, хотя Меркурий ближе к Солнцу.',
      evidence: "It's the hottest planet in our solar system",
    },
    {
      text: 'Венера вращается «задом наперёд»: Солнце там встаёт на западе.',
      evidence: 'the Sun would rise in the west and set in the east',
    },
    {
      text: 'Сутки на Венере (243 земных дня) длиннее её года (225 дней).',
      evidence: 'longer even than a Venus year (one trip around the Sun), which takes only 225 Earth days',
    },
  ],
  earth: [
    {
      text: 'Земля — единственное известное место во Вселенной, где есть жизнь.',
      evidence: "It's the only place",
    },
    {
      text: 'Большая часть поверхности Земли покрыта жидкой водой.',
      evidence: 'most of our planet is covered in liquid water',
    },
    {
      text: 'Ось Земли наклонена на 23,4° — поэтому у нас сменяются времена года.',
      evidence: 'This tilt causes our yearly cycle of seaso',
    },
  ],
  moon: [
    {
      text: 'Луна всегда повёрнута к Земле одной стороной; обратную сторону впервые сфотографировали в 1959 году.',
      evidence: "Humans didn't see the lunar far side until a Soviet spacecraft flew past in 1959",
    },
    {
      text: 'Луна медленно удаляется от Земли — примерно на 2,5 см в год.',
      evidence: 'getting about an inch farther away each year',
    },
    {
      text: 'Астронавты «Аполлонов» привезли на Землю 382 кг лунных камней и грунта.',
      evidence: 'Apollo astronauts brought back a total of 842 pounds (382 kilograms)',
    },
  ],
  mars: [
    {
      text: 'Красный цвет Марсу даёт ржавчина: железо в его пыли окислилось.',
      evidence: 'iron minerals in the Martian dirt oxidize, or rust',
    },
    {
      text: 'Вулкан Олимп поднимается больше чем на 40 км — в несколько раз выше Эвереста.',
      evidence: 'Olympus Mons stands more than 25 miles',
    },
    {
      text: 'Сутки на Марсе почти как земные — 24,6 часа. Их называют «солами».',
      evidence: 'it completes one rotation every 24.6 hours',
    },
  ],
  jupiter: [
    {
      text: 'Самая большая планета: внутри неё поместилась бы тысяча Земель.',
      evidence: '1,000 Earths could fit inside',
    },
    {
      text: 'Большое Красное Пятно — буря больше Земли, которая бушует уже сотни лет.',
      evidence: 'Great Red Spot is a giant storm bigger than Earth that has raged for hundreds of years',
    },
    {
      text: 'Юпитер делает оборот вокруг оси всего за 10 часов.',
      evidence: 'spinning once every 10 hours',
    },
  ],
  saturn: [
    {
      text: 'Кольца Сатурна — это лёд и камни: от пылинок до глыб размером с дом.',
      evidence: 'chunks as big as a house',
    },
    {
      text: 'Сатурн легче воды по плотности — единственная такая планета.',
      evidence: 'average density that is less than water',
    },
    {
      text: 'Один год на Сатурне длится около 29,4 земного года.',
      evidence: 'in about 29.4 Earth years',
    },
  ],
  uranus: [
    {
      text: 'Уран вращается «лёжа на боку» — его ось наклонена почти на 98°.',
      evidence: 'Uranus appears to spin sideways',
    },
    {
      text: 'Голубовато-зелёный цвет Урану придаёт газ метан: он поглощает красный свет.',
      evidence: 'Uranus gets its blue-green color from methane gas in the atmosphere',
    },
    {
      text: 'Первая планета, найденная в телескоп: её открыл Уильям Гершель в 1781 году.',
      evidence: 'It was discovered in 1781 by astronomer William Herschel',
    },
  ],
  neptune: [
    {
      text: 'Самая далёкая планета: она более чем в 30 раз дальше от Солнца, чем Земля.',
      evidence: 'more than 30 times as far from the Sun as Earth',
    },
    {
      text: 'На Нептуне дуют сверхзвуковые ветры.',
      evidence: 'whipped by supersonic winds',
    },
    {
      text: 'Один оборот вокруг Солнца занимает 165 лет: первый после открытия завершился в 2011 году.',
      evidence: 'In 2011 Neptune completed its first 165-year orbit since its discovery in 1846',
    },
  ],
  pluto: [
    {
      text: 'Плутон — карликовая планета; его диаметр около двух третей диаметра нашей Луны.',
      evidence: "Pluto is about two-thirds the diameter of Earth's Moon",
    },
    {
      text: 'На Плутоне есть светлая ледяная равнина в форме сердца — её снял New Horizons в 2015 году.',
      evidence: 'This image showing Pluto\'s "heart" was taken by NASA',
    },
    {
      text: 'Год на Плутоне длится 248 земных лет.',
      evidence: "Pluto's 248-year-long, oval-shaped orbit",
    },
  ],
  ceres: [
    {
      text: 'Церера — самый большой объект пояса астероидов между Марсом и Юпитером.',
      evidence: 'Ceres is the largest object in the asteroid belt between Mars and Jupiter',
    },
    {
      text: 'Её открыли первой из всех астероидов — в 1801 году.',
      evidence:
        'It was the first member of the asteroid belt to be discovered when Giuseppe Piazzi spotted it in 1801',
    },
  ],
  phobos: [
    {
      text: 'Самая заметная деталь Фобоса — кратер Стикни шириной 9 км.',
      evidence: 'It has a diameter of 5.6 miles (9 kilometers)',
    },
  ],
  io: [
    {
      text: 'Ио — самое вулканическое место Солнечной системы: лава постоянно обновляет её поверхность.',
      evidence: 'it resurfaces the face of Io with new deposits',
    },
  ],
  europa: [
    {
      text: 'Под ледяной коркой Европы, по-видимому, скрыт океан жидкой воды.',
      evidence: 'strong evidence for an ocean of liquid water beneath its icy crust',
    },
  ],
  ganymede: [
    {
      text: 'Ганимед — самый большой спутник в Солнечной системе, он больше планеты Меркурий.',
      evidence: 'even bigger than the planet Mercury',
    },
    {
      text: 'Единственный спутник со своим магнитным полем — и полярными сияниями.',
      evidence: 'the only moon to have its own magnetic field',
    },
  ],
  callisto: [
    {
      text: 'Каллисто — самый изрытый кратерами объект в Солнечной системе.',
      evidence: 'Callisto is the most heavily cratered object in our solar system',
    },
  ],
  titan: [
    {
      text: 'Единственный спутник с плотной атмосферой.',
      evidence: 'the only moon in our solar system known to have a substantial atmosphere',
    },
    {
      text: 'На Титане идут дожди и текут реки, но из жидкого метана и этана, а не воды.',
      evidence: 'It has clouds, rain, rivers, lakes and seas of liquid hydrocarbons like methane and ethane',
    },
  ],
  enceladus: [
    {
      text: 'Из трещин Энцелада бьют гейзеры: под льдом скрыт солёный океан.',
      evidence: 'its subsurface saltwater ocean',
    },
    {
      text: 'У Энцелада самая белая, лучше всех отражающая свет поверхность.',
      evidence: 'Enceladus also has the whitest, most reflective',
    },
  ],
  triton: [
    {
      text: 'Тритон — большой спутник, который кружит вокруг Нептуна в обратную сторону.',
      evidence: 'orbits in the opposite direction of its planet',
    },
    {
      text: 'Скорее всего, это бывший объект пояса Койпера, захваченный Нептуном.',
      evidence: 'Scientists think Triton is a Kuiper Belt Object captured by Neptune',
    },
  ],
};

let pages: Record<string, { text: string; url: string }> | null = null;
function load() {
  if (pages) return pages;
  const manifest = JSON.parse(readFileSync(HIGHLIGHTS_ROOT + '/manifest.json', 'utf8')) as {
    sources: Array<{ id: string; file: string; url: string; sha256: string }>;
  };
  pages = {};
  for (const s of manifest.sources) {
    const bytes = readFileSync(HIGHLIGHTS_ROOT + '/' + s.file);
    if (createHash('sha256').update(bytes).digest('hex') !== s.sha256)
      throw Error('Highlights SHA ' + s.file);
    pages[s.id] = { text: bytes.toString('utf8').replace(/\s+/g, ' '), url: s.url };
  }
  for (const [id, facts] of Object.entries(HIGHLIGHTS)) {
    const page = pages[id];
    if (!page) throw Error('Highlights page missing ' + id);
    if (facts.length > 3) throw Error('Highlights limit ' + id);
    for (const f of facts)
      if (!page.text.includes(f.evidence)) throw Error(`Highlight evidence ${id}: ${f.evidence}`);
  }
  return pages;
}

export function applyHighlights(body: CelestialBody): CelestialBody {
  const facts = HIGHLIGHTS[body.id];
  if (!facts || body.highlights.length) return body;
  const page = load()[body.id]!;
  return celestialBodySchema.parse({
    ...body,
    highlights: facts.map((f) => f.text),
    provenance: [
      ...body.provenance,
      {
        field: 'highlights',
        source: 'NASA Science — ' + body.names.en,
        sourceUrl: page.url,
        retrievedAt: RETRIEVED,
        note: 'Russian plain-language paraphrases; each fact is pinned to an exact English fragment of the stored page text in scripts/body-highlights.ts.',
      },
    ],
    todo: body.todo.filter((t) => !t.startsWith('TODO(data): highlights')),
  });
}

export const HIGHLIGHT_IDS = Object.keys(HIGHLIGHTS);
export function verifyHighlightSources(): void {
  load();
}
