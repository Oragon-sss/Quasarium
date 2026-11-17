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
/** P1-07: pages for the remaining atlas bodies, same snapshot procedure. */
export const HIGHLIGHTS_ROOT_P1_07 = 'data/raw-snapshots/p1-07-nasa-science-2026-11-17';
const ROOTS = [HIGHLIGHTS_ROOT, HIGHLIGHTS_ROOT_P1_07];

/** Moons described on their own page under another id, or on their parent's page. */
const PAGE_OF: Record<string, string> = {
  'pluto-iau-1': 'charon',
  'eris-iau-1': 'eris',
  'haumea-iau-1': 'haumea',
  'haumea-iau-2': 'haumea',
  'makemake-s-2015-136472-1': 'makemake',
  'neptune-iau-8': 'proteus',
  'neptune-iau-2': 'nereid',
};
const PAGE_TITLE: Record<string, string> = {
  charon: 'Charon',
  eris: 'Eris',
  haumea: 'Haumea',
  makemake: 'Makemake',
  proteus: 'Proteus',
  nereid: 'Nereid',
};
const pageOf = (id: string) => PAGE_OF[id] ?? id;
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
    {
      text: 'Сутки на Церере длятся всего 9 часов — одни из самых коротких в Солнечной системе.',
      evidence: 'completes one rotation every 9 hours',
    },
  ],
  phobos: [
    {
      text: 'Самая заметная деталь Фобоса — кратер Стикни шириной 9 км.',
      evidence: 'It has a diameter of 5.6 miles (9 kilometers)',
    },
    {
      text: 'Фобос облетает Марс три раза в сутки.',
      evidence: 'It orbits Mars three times a day',
    },
    {
      text: 'Фобос медленно приближается к Марсу: примерно через 50 миллионов лет он упадёт на планету или рассыплется в кольцо.',
      evidence: 'the moon will either crash into Mars in 50 million years or break up into a ring',
    },
  ],
  io: [
    {
      text: 'Ио — самое вулканическое место Солнечной системы: лава постоянно обновляет её поверхность.',
      evidence: 'it resurfaces the face of Io with new deposits',
    },
    {
      text: 'На Ио сотни вулканов, и некоторые выбрасывают фонтаны лавы на десятки километров вверх.',
      evidence: 'with hundreds of volcanoes, some erupting lava fountains dozens of miles',
    },
    {
      text: 'Извержения на Ио бывают такими мощными, что их видно в большие телескопы с Земли.',
      evidence: 'seen with large telescopes on Earth',
    },
  ],
  europa: [
    {
      text: 'Под ледяной коркой Европы, по-видимому, скрыт океан жидкой воды.',
      evidence: 'strong evidence for an ocean of liquid water beneath its icy crust',
    },
    {
      text: 'Поверхность Европы почти целиком состоит из водяного льда.',
      evidence: 'surface composition is mostly water ice',
    },
    {
      text: 'Края трещин во льду Европы совпадают друг с другом, как кусочки пазла.',
      evidence: 'like pieces of a jigsaw puzzle',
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
    {
      text: 'В подземном океане Ганимеда может быть больше воды, чем на всей поверхности Земли.',
      evidence: 'may hold more water than all the water on Earth',
    },
  ],
  callisto: [
    {
      text: 'Каллисто — самый изрытый кратерами объект в Солнечной системе.',
      evidence: 'Callisto is the most heavily cratered object in our solar system',
    },
    {
      text: 'Под поверхностью Каллисто, возможно, прячется солёный океан.',
      evidence: 'a salty ocean beneath its surface',
    },
    {
      text: 'Её открыл Галилео Галилей в 1610 году — вместе с тремя другими большими спутниками Юпитера.',
      evidence: 'were discovered in 1610 by Italian scientist Galileo Galilei',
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
    {
      text: 'Титан больше нашей Луны и даже больше планеты Меркурий.',
      evidence: 'larger than even the planet Mercury',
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
    {
      text: 'Ледяные брызги Энцелада расходятся вдоль его орбиты и образуют одно из колец Сатурна.',
      evidence: 'its spray of icy particles spreads out into the space around its orbit',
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
    {
      text: 'На Тритоне бьют гейзеры: это один из немногих геологически активных спутников.',
      evidence: 'Voyager 2 also found Triton has active geysers',
    },
  ],
  deimos: [
    {
      text: 'Деймос — меньший из двух спутников Марса, всего около 15 × 12 × 11 км.',
      evidence: '(15 by 12 by 11 kilometers)',
    },
    {
      text: 'Он облетает Марс за 30 часов.',
      evidence: 'Deimos orbits Mars every 30 hours',
    },
    {
      text: 'Имя Деймос означает «ужас»; в мифах он брат Фобоса.',
      evidence: 'whose name means dread, is the brother of Phobos',
    },
  ],
  mimas: [
    {
      text: 'Кратер Гершель занимает треть Мимаса — спутник похож на «Звезду смерти» из «Звёздных войн».',
      evidence: 'which stretches a third of the way across the face of the moon',
    },
    {
      text: 'Мимас почти целиком состоит из водяного льда.',
      evidence: 'consists almost entirely of water ice',
    },
    {
      text: 'Мимас облетает Сатурн быстрее, чем за сутки: всего за 22 часа 36 минут.',
      evidence: 'takes only 22 hours and 36 minutes to complete an orbit',
    },
  ],
  tethys: [
    {
      text: 'Тефия почти целиком изо льда и по плотности чуть легче воды.',
      evidence: 'density is 0.97 times that of liquid water',
    },
    {
      text: 'Кратер Одиссей на Тефии шириной 400 км — почти две пятых всего спутника.',
      evidence: 'Odysseus Crater is 250 miles (400 kilometers) in diameter',
    },
    {
      text: 'Через Тефию от северного полюса до южного тянется огромный каньон Итака.',
      evidence: 'runs roughly from the Tethyan north pole to its south pole',
    },
  ],
  dione: [
    {
      text: 'Диона кружит вокруг Сатурна примерно на том же расстоянии, что Луна вокруг Земли.',
      evidence: 'which is roughly the same distance that our Moon orbits Earth',
    },
    {
      text: 'Её постоянно засыпает тончайшая ледяная пыль от гейзеров Энцелада.',
      evidence: 'The dust in the E-ring ultimately comes from Enceladus',
    },
    {
      text: 'Светлые «паутинки» на Дионе оказались ледяными обрывами высотой в сотни метров.',
      evidence: 'bright canyon ice walls (some of them several hundred meters high)',
    },
  ],
  rhea: [
    {
      text: 'Рея — второй по величине спутник Сатурна.',
      evidence: 'Rhea is the second largest moon of Saturn',
    },
    {
      text: 'Учёные сравнивают Рею с замёрзшим грязным снежком: это смесь льда и камня.',
      evidence: 'a frozen dirty snowball',
    },
    {
      text: 'У Реи нашли очень тонкую атмосферу с кислородом — впервые у другого мира, кроме Земли.',
      evidence: 'It was the first time a spacecraft directly captured molecules of an oxygen atmosphere',
    },
  ],
  iapetus: [
    {
      text: 'Одна сторона Япета тёмная, как уголь, а другая светлая — его называют «инь и ян» спутников Сатурна.',
      evidence: 'Iapetus has been called the yin and yang of the Saturn moons',
    },
    {
      text: 'По экватору Япета тянется цепь гор высотой до 10 км.',
      evidence: 'a chain of 6-mile (10-km) high mountains girdling the moon',
    },
    {
      text: 'С Япета, единственного из больших спутников, хорошо видны кольца Сатурна.',
      evidence: 'Iapetus is the only large moon from which there is a nice view of the rings of Saturn',
    },
  ],
  miranda: [
    {
      text: 'Миранда выглядит так, будто её собрали из плохо подогнанных кусков.',
      evidence: 'looks like it was pieced together from parts',
    },
    {
      text: 'Её каньоны до 12 раз глубже Большого каньона на Земле.',
      evidence: 'as much as 12 times as deep as the Grand Canyon',
    },
    {
      text: 'Это самый маленький и самый близкий к Урану из пяти его крупных спутников.',
      evidence: 'Miranda is the smallest and closest to the planet',
    },
  ],
  ariel: [
    {
      text: 'У Ариэля самая молодая поверхность среди всех спутников Урана.',
      evidence: 'surface appears to be the youngest of all the moons of Uranus',
    },
    {
      text: 'Ариэль — самый светлый из пяти крупных спутников Урана.',
      evidence: 'Ariel has the brightest surface of the five largest Uranian moons',
    },
    {
      text: 'Он примерно наполовину из водяного льда и наполовину из камня.',
      evidence: 'roughly equal amounts of water ice and silicate rock',
    },
  ],
  umbriel: [
    {
      text: 'Умбриэль — самый тёмный из крупных спутников Урана: отражает лишь 16% света.',
      evidence: 'It reflects only 16 percent of the light that strikes its surface',
    },
    {
      text: 'На его тёмной поверхности видно загадочное светлое кольцо шириной около 140 км.',
      evidence: 'a curious bright ring about 90 miles (140 kilometers) in diameter',
    },
    {
      text: 'Он назван в честь злого духа из поэмы Александра Поупа.',
      evidence: 'Umbriel is named for a malevolent spirit',
    },
  ],
  titania: [
    {
      text: 'Титания — самый большой спутник Урана.',
      evidence: 'largest moon. Images taken by Voyager 2 almost 200 years after',
    },
    {
      text: 'По Титании тянутся долины-разломы длиной почти 1600 км.',
      evidence: 'some nearly 1,000 miles (1,609 kilometers) long',
    },
    {
      text: 'Названа в честь королевы фей из пьесы Шекспира «Сон в летнюю ночь».',
      evidence: 'Titania is named for the queen of the fairies',
    },
  ],
  oberon: [
    {
      text: 'Оберон — второй по величине спутник Урана.',
      evidence: 'Oberon is the second largest moon of Uranus',
    },
    {
      text: 'Он весь в кратерах, а одна гора поднимается примерно на 6 км.',
      evidence: 'Oberon has at least one large mountain that rises about 6 km off the surface',
    },
    {
      text: 'Оберон наполовину изо льда и наполовину из камня.',
      evidence: 'Oberon is composed of roughly half ice and half rock',
    },
  ],
  'neptune-iau-8': [
    {
      text: 'Протей — один из самых тёмных объектов Солнечной системы: он отражает лишь 6% света.',
      evidence: 'Proteus reflects only six percent of the sunlight that hits it',
    },
    {
      text: 'Его открыл «Вояджер-2» только в 1989 году: с Земли такой тёмный спутник не заметили.',
      evidence: 'Proteus was discovered in 1989 by the Voyager 2 spacecraft',
    },
    {
      text: 'Протей похож на коробку: будь он чуть массивнее, стал бы круглым.',
      evidence: 'The moon has an odd box-like shape',
    },
  ],
  'neptune-iau-2': [
    {
      text: 'У Нереиды одна из самых вытянутых орбит среди всех спутников.',
      evidence: 'it has one of the most eccentric orbits of any moon in our solar system',
    },
    {
      text: 'Нереида так далеко от Нептуна, что облетает его за 360 земных суток.',
      evidence: 'it requires 360 Earth days to make one orbit',
    },
    {
      text: 'Её открыли с Земли, в обычный телескоп, в 1949 году.',
      evidence: 'Nereid was discovered on May 1, 1949 by Gerard P. Kuiper with a ground-based telescope',
    },
  ],
  'pluto-iau-1': [
    {
      text: 'Харон вдвое меньше Плутона — это самый большой спутник по сравнению со своим хозяином.',
      evidence: 'Charon is the largest known satellite relative to its parent body',
    },
    {
      text: 'Харон не восходит и не заходит: он всегда «висит» над одним местом Плутона.',
      evidence: 'Charon neither rises nor sets, but hovers over the same spot on Pluto',
    },
    {
      text: 'На северном полюсе Харона — красноватая «шапка».',
      evidence: 'Most striking is the reddish north (top) polar region',
    },
  ],
  eris: [
    {
      text: 'Эрида размером почти с Плутон, но в три раза дальше от Солнца.',
      evidence: 'three times farther from the Sun',
    },
    {
      text: 'После открытия Эриды в 2006 году Плутон перестал считаться планетой.',
      evidence: 'The new ruling reclassifies Pluto as a dwarf planet',
    },
    {
      text: 'Один оборот вокруг Солнца у Эриды длится 557 земных лет.',
      evidence: 'Eris takes 557 Earth years to make one trip around the Sun',
    },
  ],
  'eris-iau-1': [
    {
      text: 'Дисномия — маленький спутник Эриды: облетает её примерно за 16 суток.',
      evidence: 'Dysnomia has a nearly circular orbit lasting about 16 days',
    },
    {
      text: 'По движению Дисномии учёные узнали массу Эриды.',
      evidence: 'allow astronomers to calculate the mass of the parent body',
    },
    {
      text: 'Названа в честь дочери Эриды — богини беззакония.',
      evidence: 'the demon goddess of lawlessness',
    },
  ],
  haumea: [
    {
      text: 'Хаумеа поворачивается вокруг своей оси всего за 4 часа — одно из самых быстрых вращений среди крупных тел.',
      evidence: 'completes one rotation every 4 hours',
    },
    {
      text: 'Из-за быстрого вращения Хаумеа вытянулась, как мяч для американского футбола.',
      evidence: 'making this dwarf planet look like a football',
    },
    {
      text: 'Хаумеа — первый объект пояса Койпера, у которого нашли кольца.',
      evidence: 'Haumea is the first known Kuiper Belt Object to have rings',
    },
  ],
  'haumea-iau-1': [
    {
      text: 'Хииака — внешний из двух спутников Хаумеа; оба открыли в 2005 году.',
      evidence: 'Both were discovered in 2005 and named for the mythological daughters of Haumea',
    },
    {
      text: 'Она названа в честь богини — покровительницы острова Гавайи и танцоров хулы.',
      evidence: 'patron goddess of the island of Hawaii and of hula dancers',
    },
  ],
  'haumea-iau-2': [
    {
      text: 'Намака — внутренний, ближний к Хаумеа спутник.',
      evidence: 'Namaka is the inner moon',
    },
    {
      text: 'Названа в честь духа воды из гавайских мифов.',
      evidence: 'Namaka is a water spirit in Hawaiian mythology',
    },
  ],
  makemake: [
    {
      text: 'Макемаке — второй по яркости объект пояса Койпера после Плутона.',
      evidence: 'is the second-brightest object in the Kuiper Belt as seen from Earth',
    },
    {
      text: 'Первооткрыватели звали её «Пасхальным кроликом»: её нашли сразу после Пасхи.',
      evidence: 'Its unofficial codename was Easterbunny',
    },
    {
      text: 'На её поверхности могут лежать «градины» замёрзшего метана размером до сантиметра.',
      evidence: 'pellets of frozen methane as big as half an inch (1 centimeter) in diameter',
    },
  ],
  'makemake-s-2015-136472-1': [
    {
      text: 'Этот крошечный тёмный спутник Макемаке разглядел телескоп «Хаббл».',
      evidence: 'Hubble Space Telescope spotted a small, dark moon orbiting Makemake',
    },
    {
      text: 'Он более чем в 1300 раз тусклее Макемаке и почти теряется в её блеске.',
      evidence: 'It is more than 1,300 times fainter than Makemake',
    },
    {
      text: 'Его радиус оценивают примерно в 80 км.',
      evidence: 'its radius is estimated to be about 50 miles (80 kilometers)',
    },
  ],
};

let pages: Record<string, { text: string; url: string }> | null = null;
function load() {
  if (pages) return pages;
  pages = {};
  for (const root of ROOTS) {
    const manifest = JSON.parse(readFileSync(root + '/manifest.json', 'utf8')) as {
      sources: Array<{ id: string; file: string; url: string; sha256: string }>;
    };
    for (const s of manifest.sources) {
      const bytes = readFileSync(root + '/' + s.file);
      if (createHash('sha256').update(bytes).digest('hex') !== s.sha256)
        throw Error('Highlights SHA ' + s.file);
      if (pages[s.id]) throw Error('Highlights page id repeated ' + s.id);
      pages[s.id] = { text: bytes.toString('utf8').replace(/\s+/g, ' '), url: s.url };
    }
  }
  for (const [id, facts] of Object.entries(HIGHLIGHTS)) {
    const page = pages[pageOf(id)];
    if (!page) throw Error('Highlights page missing ' + id);
    if (facts.length > 3) throw Error('Highlights limit ' + id);
    for (const f of facts)
      if (!page.text.includes(f.evidence)) throw Error(`Highlight evidence ${id}: ${f.evidence}`);
  }
  return pages;
}

/**
 * Authoritative: the body's highlights become exactly the listed facts, with
 * one provenance row. Idempotent, so facts can be added to filled cards.
 */
export function applyHighlights(body: CelestialBody): CelestialBody {
  const facts = HIGHLIGHTS[body.id];
  if (!facts) return body;
  const pageId = pageOf(body.id);
  const page = load()[pageId]!;
  return celestialBodySchema.parse({
    ...body,
    highlights: facts.map((f) => f.text),
    provenance: [
      ...body.provenance.filter((p) => p.field !== 'highlights'),
      {
        field: 'highlights',
        source: 'NASA Science — ' + (PAGE_TITLE[pageId] ?? body.names.en),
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
