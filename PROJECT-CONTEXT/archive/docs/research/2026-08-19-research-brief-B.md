# Quasarium — мастер-план разработки для Product/Art Director, Claude Opus 5 и Kimi K3

## Executive summary

**Quasarium** предлагается зафиксировать не как «сайт про космос», а как **интерактивный образовательный 3D-атлас**, в котором главным способом навигации является масштабирование самой Солнечной системы. Первый MVP сознательно ограничивается одним вертикальным сценарием:

**Солнечная система → планета → система спутников → отдельный спутник/небесное тело → подробное изучение.**

То есть пользователь открывает всю Солнечную систему, нажимает, например, на Юпитер, камера переносит его к Юпитеру, появляются крупные спутники, он выбирает Европу — и переходит на максимально близкий уровень изучения Европы. Обратное отдаление возвращает его сначала к системе Юпитера, затем ко всей Солнечной системе. В первой версии **не нужны** посадки на поверхность, космический корабль, вся галактика или наблюдаемая Вселенная: сначала необходимо довести этот один переход между тремя масштабами до состояния, когда он красив, понятен, быстр и технически устойчив.

Распределение команды выглядит обоснованно. Anthropic позиционирует **Claude Opus 5** как модель для сложного agentic coding и длительной многошаговой инженерной работы; Claude Code способен работать с кодовой базой, изменять файлы, запускать команды, тесты и интегрироваться с GitHub. У Opus 5 контекст в 1 млн токенов, поэтому ему подходит роль **Tech Lead / Architect / Reviewer**. citeturn0search1turn0search4turn8search0 Kimi, в свою очередь, прямо демонстрирует **Kimi K3** для 3D reasoning, coding и vision, включая цикл «код → live screenshot → визуальное исправление»; Kimi Websites умеет восстанавливать интерфейс по макету, скриншоту или записи экрана и итеративно дорабатывать работающий preview. Поэтому Kimi логично отдать **UI, 3D presentation, shaders, materials, transitions и screenshot-driven visual iteration**. citeturn0search0turn0search2turn7search0turn7search3

Полная автономная постановка уже записана в файл:

**[Скачать QUASARIUM_MASTER_PROJECT_BRIEF_RU.md](sandbox:/mnt/data/QUASARIUM_MASTER_PROJECT_BRIEF_RU.md)**

Это основной документ, который можно одновременно отправить Opus 5 и Kimi K3. Он специально сформулирован так, чтобы отсутствие необязательных ссылок, выбранного хостинга или финального варианта Солнца **не останавливало старт разработки**.

## Продукт, визуальный язык и пользовательский опыт

Центральная идея Quasarium — заменить традиционную структуру «главная → каталог → статья» пространственной навигацией. **Карта является продуктом, а не фоном продукта.** Энциклопедическая информация появляется как contextual layer поверх того, что пользователь уже выбрал в пространстве.

Для MVP зафиксированы три масштаба:

```text
SOLAR_SYSTEM
      ↓
PLANET_SYSTEM
      ↓
BODY_DETAIL
```

Например:

```text
Солнечная система
        ↓
     Юпитер
        ↓
Юпитер + спутники
        ↓
     Европа
        ↓
Подробное изучение Европы
```

Максимальное приближение первой версии — **небесное тело целиком**. Никакого выхода на поверхность пока не требуется.

Для первой содержательно завершённой версии стоит реализовать Солнце, восемь планет и ограниченный набор крупных спутников. Это позволит показать сам принцип Quasarium, не превращая MVP в задачу по каталогизации сотен лун. NASA сейчас описывает Солнечную систему как Солнце, восемь планет, пять официально признанных карликовых планет и сотни спутников; количество известных спутников меняется по мере новых подтверждений, поэтому архитектура данных должна допускать последующее расширение каталога, а не хардкодить его в UI. citeturn6search1turn6search4turn6search10

Предлагаемый набор featured moons для MVP:

| Планета | Спутники в первом содержательном наборе |
|---|---|
| Земля | Луна |
| Марс | Фобос, Деймос |
| Юпитер | Ио, Европа, Ганимед, Каллисто |
| Сатурн | Титан, Энцелад, Рея, Диона, Япет |
| Уран | Миранда, Ариэль, Титания, Оберон |
| Нептун | Тритон |

При этом интерфейс должен писать **«Основные спутники»**, а не создавать впечатление, будто это полный список.

Визуальная система фиксируется вокруг почти чёрной основы и направленного перехода:

```text
Solar Orange
    ↓
Solar Gold
    ↓
Magenta
    ↓
Cosmic Violet
    ↓
Deep Purple
    ↓
Space Black
```

Рабочая палитра:

| Назначение | Значение |
|---|---:|
| Space Black | `#07030F` |
| Deep Space | `#0D0718` |
| Solar Orange | `#FF7A18` |
| Solar Gold | `#FFB45A` |
| Ember | `#E24A22` |
| Nebula Magenta | `#B43CFF` |
| Cosmic Violet | `#6B35FF` |
| Deep Violet | `#32145F` |
| Primary Text | `#F6F2FF` |
| Secondary Text | `#B8AEC9` |

При этом фон **не должен выглядеть как простой CSS-градиент**. Оранжевый визуально связан с направлением на Солнце и солнечным свечением, фиолетовый — с глубоким космосом, а большая часть кадра остаётся достаточно тёмной, чтобы планеты и UI читались.

Особый арт-объект — **Солнце**. Предыдущий вариант, судя по заданному направлению, был слишком похож на гладкую оранжевую сферу. Production-вариант должен иметь визуально неоднородную фотосферу, контролируемое свечение, тонкую корону и редкие протуберанцы; художественная orange→purple палитра должна преимущественно формироваться окружением и lighting, а не превращать само Солнце в фантастическую фиолетово-оранжевую огненную планету.

Kimi получает обязательный visual discovery package:

| Материал | Количество | Требование |
|---|---:|---|
| Realistic Sun concepts | 10 | без UI, 16:9, 2K/4K, разные решения |
| Main-menu clean wallpapers | 10 | абсолютно без текста, кнопок, рамок и логотипов |
| Contact sheet: Sun | 1 | все десять вариантов |
| Contact sheet: wallpapers | 1 | все десять вариантов |
| Desktop compositions | 3 | реальный UI поверх будущей сцены |
| Mobile compositions | 2 | отдельная мобильная композиция |

Kimi действительно подходит для такого процесса: официальная документация Kimi описывает генерацию интерфейсов по design mockup, screenshot и screen recording, последующий preview и разговорные итерации; мультимодальный K3 также умеет анализировать изображения и видео и генерировать React/HTML/Vue. citeturn7search0turn7search3 Для чистой генерации изображений Kimi также документирует creative-design plugins с поддержкой нескольких разрешений вплоть до 4K, если соответствующий инструмент доступен в используемом режиме Kimi. citeturn7search5

Предлагаемая desktop-композиция:

```text
┌───────────────────────────────────────────────────────────────┐
│ QUASARIUM      Solar System / Jupiter      Search    Settings │
├────────────┬────────────────────────────────────┬─────────────┤
│            │                                    │             │
│ Explore    │                                    │  JUPITER    │
│            │                                    │             │
│ Solar      │             3D SPACE               │  facts      │
│ System     │                                    │  orbit      │
│            │            ● Jupiter               │  moons      │
│ Favorites  │        · Europa · Ganymede         │  sources    │
│            │                                    │             │
└────────────┴────────────────────────────────────┴─────────────┘
```

На мобильном постоянные боковые панели исчезают: contextual inspector становится **bottom sheet**, а основная площадь остаётся за 3D.

## Архитектура сцен, данных и ассетов

Базовую реализацию имеет смысл строить на **TypeScript + React + Three.js + React Three Fiber**. Three.js уже предоставляет LOD, loaders для glTF и GPU-compressed KTX2 textures; GLTFLoader поддерживает интеграцию с Draco, Meshopt и KTX2. citeturn1search2turn1search4turn1search6turn1search13

Ключевое архитектурное решение: **не пытаться моделировать всё как одну бесконечную физически масштабную сцену**.

Научные данные хранятся отдельно:

```text
radiusKm
massKg
semiMajorAxisKm
orbitalPeriodDays
inclinationDeg
...
```

А рендер получает их через отдельный адаптер:

```text
Scientific Data
      ↓
Scale Adapter
      ↓
Current Scene Scale
      ↓
Display Coordinates
```

То есть Earth–Moon distance может быть научно сохранена корректно, но визуально сжата, если настоящий масштаб делает интерфейс непригодным. Если расстояния адаптированы для читаемости, UI должен это честно обозначать.

Рекомендуемая файловая архитектура:

```text
src/
├── app/
│   ├── routes/
│   └── providers/
│
├── core/                   ← Opus
│   ├── engine/
│   ├── camera/
│   ├── scale/
│   ├── lod/
│   ├── assets/
│   ├── interaction/
│   └── performance/
│
├── data/                   ← Opus
│   ├── schema/
│   ├── bodies/
│   ├── ephemeris/
│   ├── ingestion/
│   └── provenance/
│
├── visual/                 ← Kimi
│   ├── sun/
│   ├── planets/
│   ├── moons/
│   ├── shaders/
│   ├── materials/
│   ├── effects/
│   ├── background/
│   └── orbits/
│
├── components/             ← Kimi, API review by Opus
│   ├── navigation/
│   ├── inspector/
│   ├── search/
│   ├── breadcrumbs/
│   └── mobile/
│
└── tests/                  ← Opus
```

Это важно для работы двух агентов: **Opus владеет механизмом, Kimi — представлением механизма**.

Camera API должен быть централизован. Вместо того чтобы каждый компонент самостоятельно двигал камеру, UI вызывает что-то вроде:

```ts
focusObject(id)
enterPlanetSystem(id)
enterBodyDetail(id)
zoomOut()
resetView()
```

Так Kimi сможет сколько угодно менять кнопки, панели и переходы, не разрушая state machine.

LOD в Quasarium следует понимать шире, чем просто «уменьшить количество полигонов»:

```text
далеко
  ↓
point / marker / tiny sphere

средне
  ↓
simple sphere + 1K/2K texture

близко
  ↓
higher detail + 2K/4K texture

hero
  ↓
best texture + atmosphere/clouds/effects
```

Three.js `LOD` поддерживает уровни на разных расстояниях и параметр hysteresis, полезный для избежания постоянного переключения около границы. citeturn1search13 Для Quasarium Opus может поверх этого реализовать собственные screen-aware thresholds, потому что здесь LOD зависит ещё и от текущего логического масштаба.

Для ассетов предпочтительна схема:

```text
Earth
├── albedo-1k.ktx2
├── albedo-2k.ktx2
├── albedo-4k.ktx2
├── normal-2k.ktx2
└── clouds-2k.ktx2
```

Планете, как правило, не нужен отдельный тяжёлый GLB: sphere geometry плюс карты материалов дешевле и проще. Сложную уникальную геометрию можно хранить в glTF/GLB. Three.js `KTX2Loader` транскодирует Basis Universal textures в поддерживаемый GPU-формат, а Draco уменьшает размер геометрии ценой клиентского decoding; потому применять compression следует осознанно, измеряя выигрыш. citeturn1search4turn1search6

Особенно важен **AssetManager**. Three.js прямо указывает, что texture resources нужно освобождать через `dispose()`, а GLTFLoader предупреждает, что связанные image bitmap resources не обязательно автоматически исчезают сразу после удаления ссылок. Поэтому вход/выход пользователя из Earth → Moon → Earth должен тестироваться на отсутствие постоянного роста GPU resources. citeturn1search2turn1search14

AssetManager Opus должен уметь:

```text
request
  ↓
cache lookup
  ↓
deduplicate concurrent load
  ↓
low/medium/high asset
  ↓
reference count
  ↓
dispose when genuinely unused
```

И обязательно иметь fallback: если 4K-текстура не загрузилась, объект остаётся доступным на 2K или 1K.

## Научные данные, NASA/ESA и права использования

Главным источником позиционных и орбитальных данных для MVP разумно сделать **NASA/JPL Horizons**. API умеет возвращать observer ephemerides, vectors, orbital elements и другие типы расчётов. citeturn3search1 Однако JPL SSD/CNEOS публикует важные ограничения: запросы должны выполняться по одному, форматы могут изменяться, сервис работает best-effort, а эти API нельзя просто встраивать непосредственно в сайт из браузера из-за CORS policy. citeturn3search7

Поэтому правильная архитектура:

```text
JPL Horizons
      ↓
data-sync script / backend job
      ↓
raw snapshot
      ↓
normalizer + validator
      ↓
Quasarium JSON
      ↓
CDN / frontend
```

А не:

```text
Browser
   ↓
JPL API every page load   ← НЕ ДЕЛАТЬ
```

Это одновременно делает frontend стабильнее и позволяет сохранять provenance.

### Источники данных

| Источник | Использование | Приоритет |
|---|---|---|
| **JPL Horizons** | орбиты, положения, векторы, валидация | MVP |
| **JPL NAIF/SPICE** | высокоточная геометрия и precompute | следующий уровень |
| **NASA Science Solar System** | проверенные справочные данные | MVP |
| **NASA PDS** | mission science data и imagery | MVP/далее |
| **NASA Images** | поисковая медиатека | вспомогательно |
| **ESA Planetary Science Archive** | данные миссий ESA по Солнечной системе | далее |
| **ESA ESASky** | небесные datasets | после Solar System |
| **Gaia** | звёздные каталоги | будущая галактическая версия |

NASA Planetary Data System является долгосрочным архивом цифровых продуктов планетарных миссий и других планетологических наблюдений, поэтому он подходит как источник научных изображений и более глубоких datasets. citeturn6search2turn6search8 JPL SPICE/NAIF предназначен для расчёта геометрических параметров наблюдений и работы с ephemeris kernels; это хороший кандидат для более точного server-side/precomputed слоя позднее. citeturn6search3turn6search6 ESA Planetary Science Archive, в свою очередь, предоставляет данные миссий ESA по объектам Солнечной системы. citeturn3search15

Критически важно разделить **данные** и **права на медиа**.

NASA указывает, что agency media обычно можно использовать для образовательных и информационных целей, при этом NASA следует указывать как источник. Однако на NASA-сайтах могут находиться материалы третьих сторон, а использование logos/identifiers и коммерческое продвижение имеют отдельные ограничения. Поэтому правило «всё с nasa.gov автоматически public domain» слишком грубое для production-проекта. citeturn4search0turn4search7turn4search10

ESA существенно строже: опубликованные ESA images/videos защищены copyright; образовательное, редакционное и информационное использование допускается при соблюдении attribution requirements, но коммерческое использование обычно требует отдельной лицензии, если конкретный материал не опубликован под специальной лицензией вроде CC BY-SA 3.0 IGO. citeturn4search2turn4search21

Поэтому Opus должен создать registry:

```text
assets/licenses/asset-registry.csv
```

с полями:

```text
asset_id
file
source_url
source_org
author
copyright_notice
license
commercial_use_status
required_credit
modified
verification_date
```

Правило production release:

> **Ни один внешний asset без понятного provenance и license status не попадает в релиз.**

Особенно для ESA: `commercial_use_status = unclear` должно означать **blocked**, если Quasarium в будущем монетизируется.

## Роли команды и правила взаимодействия

Итоговая команда:

| Участник | Функция | Последнее слово |
|---|---|---|
| **Ты** | Product Owner + Art Director | продукт, UX-направление, визуал |
| **Claude Opus 5** | Tech Lead + Architect + Reviewer | архитектура, data, engine, performance, tests |
| **Kimi K3** | Visual/UI/3D Presentation Engineer | visual implementation в утверждённой концепции |

Anthropic документирует `CLAUDE.md` как persistent project instructions, которые Claude Code читает в начале сессий; это удобно для фиксации build/test commands и проектных правил. citeturn8search3 Claude Code также поддерживает работу с отдельными subagents, hooks и GitHub Actions, а официальный GitHub integration способен реагировать на issues/PR и создавать изменения в репозитории. citeturn8search1turn8search2turn8search4

Поэтому **Opus должен первым создать фундамент репозитория и `CLAUDE.md`**, а уже затем Kimi подключается к рабочему проекту.

### Что решает Opus самостоятельно

Opus не спрашивает тебя, какую внутреннюю структуру выбрать для `AssetManager`, как назвать интерфейс camera transition или каким validator пользоваться, если решение не влияет на продукт.

Его ownership:

```text
architecture
data model
scientific/render separation
camera
scale state machine
LOD
asset loader
caching
resource disposal
data ingestion
tests
performance
CI/CD
technical review
```

### Что решает Kimi самостоятельно

Kimi не спрашивает тебя про каждую толщину border или easing, если направление уже утверждено.

Его ownership:

```text
visual system
UI composition
Sun presentation
planet materials
moon materials
shaders
background
orbits
labels
hover
selected states
transitions
responsive UI
screenshot-driven polish
```

### Что остаётся только за тобой

Ты решаешь:

```text
какой визуальный вариант лучше;
достаточно ли premium выглядит проект;
нравится ли Sun;
сохраняется ли orange→purple направление;
какие функции входят в продукт;
можно ли расширять scope;
готов ли релиз.
```

Важное правило конфликтов:

**архитектура/performance/data/tests → Opus;  
visual implementation → Kimi;  
продукт и арт-направление → ты.**

Если Kimi хочет поменять `core/engine`, это отдельный PR на review Opus. Если Opus хочет отказаться от выбранного визуального решения только ради более лёгкой реализации, он должен сначала показать измеряемую причину и альтернативу.

## Этапы разработки, ответственность и отчётность

Полный файл содержит подробную карточку каждого этапа с inputs, steps, files, acceptance и report format. Сводный производственный план выглядит так:

| Этап | Главный ответственный | Основной результат | Нежёсткая оценка |
|---|---|---|---:|
| Repository bootstrap | **Opus** | repo, stack, CI, docs, test skeleton | 0.5–1.5 дня |
| Visual discovery | **Kimi** | 10 Suns + 10 wallpapers + UI directions | 1–3 дня |
| Scientific data foundation | **Opus** | schema, dataset, provenance, sync | 2–4 дня |
| Engine / camera / scale | **Opus** | Solar↔Planet↔Body state machine | 3–6 дней |
| AssetManager / LOD | **Opus** | lazy loading, cache, disposal, LOD | 2–4 дня |
| Solar System scene | **Kimi**, review Opus | production Solar System | 4–8 дней |
| Planet System scenes | **Kimi + Opus** | planets + major moons | 4–8 дней |
| Body Detail / Inspector | **Kimi + Opus** | Moon/Europa/Titan detail | 3–5 дней |
| Menu / search / mobile | **Kimi**, review Opus | complete UI shell | 3–6 дней |
| Visual polish | **Kimi** | approved golden views | 2–5 дней |
| Performance hardening | **Opus** | budgets + mobile tiers | 2–4 дня |
| Tests / accessibility | **Opus**, fixes Kimi | stable RC suite | 2–5 дней |
| Release candidate | **Opus**, approval твоё | deployable MVP | 1–3 дня |

Практически это даёт ориентир порядка **6–10 недель** для серьёзно отполированного MVP при параллельной агентной работе. Это моя проектная оценка, а не обещание: ключевой gate — прохождение acceptance criteria, а не календарная дата.

Каждая фаза обязана закончиться не сообщением «готово», а **отчётом**:

```markdown
# Phase Report — <name>

Status: PASS | PASS WITH NOTES | REWORK
Owner:
Reviewer:
Date:
PR:

## Что сделано

## Checklist
- [x]
- [ ]

## Изменённые файлы

## Screenshots / video

## Tests

## Performance

## Data / licenses

## Risks / known limitations

## Decision log

## Следующий шаг
```

Особенно важно разделить два отчёта на визуальных этапах.

Kimi пишет:

```text
что изменено визуально
screenshots before/after
desktop/mobile
какие решения приняты
какие варианты отклонены
```

Opus пишет:

```text
FPS
draw calls
resource use
tests
architecture impact
accessibility impact
PASS / REWORK
```

А ты принимаешь визуальный результат.

### Ключевые acceptance gates

**После Engine Phase** пользователь уже должен уметь пройти:

```text
Solar System
→ Earth
→ Moon
→ Back
→ Earth
→ Back
→ Solar System
```

пусть даже на placeholder-сферах.

**После Planet System Phase:**

```text
Solar System
→ Jupiter
→ Europa
```

и

```text
Solar System
→ Saturn
→ Titan
```

работают тем же engine API, а не отдельными хаками.

**После visual phase** должны существовать стабильные golden screenshots:

```text
Solar System
Earth selected
Earth System
Moon Detail
Jupiter System
Europa Detail
Saturn System
Search
Mobile Solar System
Mobile Body Detail
```

Playwright официально поддерживает reference screenshots через `toHaveScreenshot()`, а документация рекомендует стабильную среду исполнения для visual regression; это хорошо подходит для цикла Kimi → screenshot → CI diff. citeturn5search2turn5search34

## Performance, accessibility, CI/CD и запуск агентов

Для R3F важны две конкретные практики: документация рекомендует уменьшать draw calls, включая instancing повторяющихся объектов, а также избегать React `setState` внутри быстрых render-loop операций; demand rendering можно использовать там, где сцена не обязана постоянно перерисовываться. citeturn10search0turn11search0turn11search1

Поэтому для Quasarium зафиксирован внутренний стартовый performance budget:

| Метрика | Desktop | Mobile |
|---|---:|---:|
| Целевой FPS | 60 | ≥30 |
| Frame budget | ~16.7 ms | ~33 ms |
| Draw calls baseline | ≤100 | ещё ниже |
| Visible triangles baseline | ≤500k | ≤200k |
| Initial critical transfer | стремиться ≤4 MB | ниже desktop |
| Hero textures | lazy | ≤2K по умолчанию |
| DPR | controlled | capped |
| Postprocessing | full according to budget | simplified |

Это внутренние инженерные цели, которые Opus может изменить после реального profiling, но изменение должно быть зафиксировано в ADR и отчёте. Three.js предоставляет renderer statistics через `renderer.info`, что удобно для такой instrumentation. citeturn9search4

Для обычного UI дополнительно следует ориентироваться на актуальные Core Web Vitals: **LCP ≤2.5 s, INP ≤200 ms и CLS ≤0.1** являются границами категории «good». citeturn5search1turn5search5 Это означает, что базовая оболочка интерфейса должна появляться раньше тяжёлых hero-assets 3D.

Accessibility нельзя решать только внутри canvas. Цель — **WCAG 2.2 AA для UI-слоя**. W3C устанавливает минимум 24×24 CSS pixels для pointer targets при стандартном сценарии; для Quasarium в mobile design заложен более комфортный внутренний target около 44×44. Обычный текст должен обеспечивать контраст минимум 4.5:1, а движение должно учитывать `prefers-reduced-motion`. citeturn13search0turn14search0turn5search24

Поэтому Canvas никогда не является единственной навигацией. Те же объекты доступны через:

```text
Search
Object list
Keyboard
Breadcrumbs
Inspector
```

Если 3D не загрузился или WebGL context потерян, пользователь всё равно должен иметь возможность открыть Moon или Jupiter через 2D fallback.

Для GitHub рекомендован короткоживущий branch workflow:

```text
main
│
├── feat/opus-engine
├── feat/opus-data
├── feat/kimi-solar-system
├── feat/kimi-ui
└── fix/...
```

`main` защищён. GitHub позволяет требовать успешные status checks перед merge, поэтому обязательные checks следует сделать частью branch protection. citeturn5search3turn5search7

CI:

```text
typecheck
lint
unit
integration
build
e2e
visual
asset-license-check
```

### Task для запуска Opus

Отправить ему файл и этот стартовый приказ:

```text
Ты — Tech Lead / Architect проекта Quasarium.

QUASARIUM_MASTER_PROJECT_BRIEF_RU.md является утверждённой
спецификацией. Прочитай его полностью.

Не задавай вопросы, ответы на которые уже находятся в brief.
Некритичные решения принимай самостоятельно и записывай в Decision Log.

Начни последовательно:

1. Repository bootstrap.
2. CLAUDE.md + README + architecture docs.
3. TypeScript/React/Three/R3F foundation.
4. CI/test skeleton.
5. CelestialBody schema + provenance.
6. Solar/Planet/Body scale state machine.
7. CameraController.
8. Earth/Moon placeholder vertical slice.
9. AssetManager + LOD skeleton.
10. Phase report + PR.

Ты владеешь:
architecture, data model, engine, camera, LOD,
asset loader/cache/disposal, data ingestion, tests,
performance, accessibility foundation и CI/CD.

Не меняй:
Solar System → Planet System → Body Detail,
orange→purple visual direction
и утверждённые Product/Art решения.

После каждого этапа:
PR + report + checklist + tests + screenshots +
performance notes + risks + PASS/PASS WITH NOTES/REWORK.
```

Это хорошо сочетается с Claude Code: Anthropic документирует persistent instructions через `CLAUDE.md`, работу с GitHub Actions и отдельный code-review workflow. citeturn8search3turn8search2turn8search5

### Task для запуска Kimi

```text
Ты — Visual / UI / 3D Presentation Engineer Quasarium.

QUASARIUM_MASTER_PROJECT_BRIEF_RU.md является утверждённой
спецификацией. Прочитай его полностью.

Главный visual direction:
premium cosmic / realistic / minimal,
almost-black base,
solar orange/gold → magenta → violet/deep purple.

Не превращай проект в cyberpunk HUD.

Первый этап:

1. Проанализируй приложенный визуальный референс Quasarium.
2. Создай visual-direction.md.
3. Зафиксируй palette/tokens.
4. Сгенерируй 10 РАЗНЫХ вариантов реалистичного Солнца.
5. Сгенерируй 10 РАЗНЫХ clean wallpapers главного меню.
6. На wallpapers запрещены:
   текст,
   кнопки,
   логотип,
   рамки,
   UI mockup.
7. Создай две contact sheets.
8. Создай 3 desktop UI compositions.
9. Создай 2 mobile compositions.
10. Дай собственную рекомендацию, но окончательный выбор
    оставь Product/Art Director.

После запуска production-кода каждый экран разрабатывай циклом:

implement
→ open preview
→ screenshot
→ compare
→ improve
→ screenshot again.

Core engine Opus не переписывать без отдельного review.
```

Такой процесс прямо соответствует задокументированным сильным сторонам Kimi: визуальный input, screen recordings, generation frontend code и multi-turn optimization работающего preview. citeturn7search0turn7search3

### Что должно считаться первым настоящим успехом

Не страница регистрации.  
Не настройки.  
Не энциклопедия из ста объектов.  
Не вся галактика.

Первый milestone Quasarium должен выглядеть так:

```text
              ☀

      Mercury      Venus

            🌍
             \
              Moon

                    Mars

                      Jupiter
                    / /  |  \

                               Saturn
```

Пользователь видит всю систему, выбирает Землю, камера плавно приближается, появляется Луна, он выбирает Луну и изучает её. Затем возвращается назад, выбирает Юпитер, видит его четыре крупнейших спутника, открывает Европу. Всё это происходит в одном визуальном языке, без перезагрузок и без ощущения трёх разных страниц.

**Именно этот vertical slice должен быть доведён до уровня, на котором уже понятно, зачем существует Quasarium.**

После этого архитектуру можно расширять:

```text
Solar System
    ↓
Dwarf planets
    ↓
Asteroid belt
    ↓
Comets
    ↓
Space missions
    ↓
Nearby stars
    ↓
Milky Way
    ↓
Universe
```

но не раньше, чем **Solar System → Planet → Moon** станет действительно хорошим продуктом.

**[Скачать полный автономный brief для Opus 5 и Kimi K3](sandbox:/mnt/data/QUASARIUM_MASTER_PROJECT_BRIEF_RU.md)**