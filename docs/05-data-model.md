# 05 · Модель научных данных

> **Дополнение Codex2026-10-28 · E1:** [схема идентичности спутников](../src/data/schema/satelliteCatalogue.ts) и [датированный полный реестр](atlas/satellites/README.md) отделены от активных физико-орбитальных CelestialBody.465 записей принадлежности не означают465 готовых моделей/эфемерид. В CelestialBody добавлен kind=small_body отдельно от dwarf_planet; необязательная classification.groups (main_belt/trojan/near_earth/centaur) требует provenance для classification.groups, допускает несколько обоснованных групп и только малые тела/карликовые планеты. Церера не переименовывается в астероид при принадлежности поясу. Историческая схема ниже описывает исходное ядро.

> Владелец: **Claude Opus 5**.
> Главный принцип: **научные данные хранятся в реальных единицах и никогда не искажаются ради картинки.**

---

## 1. Схема `CelestialBody`

```ts
type BodyId = string;              // 'earth', 'jupiter', 'europa' — стабильный slug
type BodyKind = 'star' | 'planet' | 'moon' | 'dwarf_planet';

interface CelestialBody {
  id: BodyId;
  kind: BodyKind;
  parentId: BodyId | null;         // 'sun' для планет, планета для спутников

  names: {
    ru: string;
    en: string;
    designation?: string;          // напр. 'Jupiter II' для Европы
  };

  physical: {
    radiusKm: number | null;              // средний радиус
    equatorialRadiusKm?: number | null;
    polarRadiusKm?: number | null;
    massKg: number | null;
    densityGCm3: number | null;
    surfaceGravityMs2: number | null;
    rotationPeriodHours: number | null;   // отрицательное = ретроградное
    axialTiltDeg: number | null;
  };

  orbit: {
    semiMajorAxisKm: number | null;
    eccentricity: number | null;
    inclinationDeg: number | null;        // к плоскости отсчёта
    orbitalPeriodDays: number | null;
    longitudeOfAscendingNodeDeg: number | null;
    argumentOfPeriapsisDeg: number | null;
    meanAnomalyAtEpochDeg: number | null;
    epoch: string | null;                 // ISO 8601, обязателен если есть элементы
    referenceFrame: string | null;        // напр. 'ecliptic J2000'
  } | null;                               // null только для Солнца

  environment: {
    meanTemperatureK: number | null;
    minTemperatureK: number | null;
    maxTemperatureK: number | null;
    atmosphere: string | null;            // краткое описание, не эссе
    hasRings: boolean | null;             // null = источник не проверен, а не «колец нет»
  };

  satellites: {
    knownCount: number | null;            // может меняться со временем
    knownCountAsOf: string | null;        // ISO-дата, обязательна если knownCount задан
    featured: BodyId[];                   // те, что показываются в MVP
  } | null;

  highlights: string[];                   // 1–3 факта «почему интересно»

  presentation: {
    visualScaleHint?: number;             // подсказка мапперу, НЕ научные данные
    defaultTextureSet: string;            // ключ в asset registry
    accentColor?: string;                 // для UI-подсветки
  };

  provenance: FieldProvenance[];          // см. ниже — обязательно непустой
  todo: string[];                         // задекларированные пробелы, см. раздел 2.1
}

interface FieldProvenance {
  field: string;                          // 'physical.radiusKm'
  source: string;                         // 'NASA/JPL Solar System Dynamics — …'
  sourceUrl: string;
  retrievedAt: string;                    // ISO-дата
  note?: string;                          // как получено, если это не прямая цитата
  uncertainty?: number;                   // опубликованная погрешность, в той же единице
}
```

---

## 2. Правила честности

1. **Нет источника — значит `null`.** Правдоподобная выдуманная цифра хуже отсутствия цифры.
2. Поле со значением **обязано** иметь запись в `provenance`. Валидатор падает, если это не так.
3. Числа хранятся в СИ или общепринятых астрономических единицах, перечисленных в схеме. Пересчёт для отображения — задача UI, не данных.
4. `knownCount` спутников всегда сопровождается датой: это меняющаяся величина.
5. `presentation.visualScaleHint` — единственное поле, связанное с картинкой; оно не участвует ни в каких научных расчётах.

### 2.1 Пробелы декларируются, а не замалчиваются

Поле `todo: string[]` содержит строки вида:

```text
TODO(data): physical.massKg — NASA Science states mass only as a comparison to Earth, not as a figure
```

Разница принципиальная: `null` без пояснения выглядит как недоделка, `null` с записью в `todo` — как осознанное решение не выдумывать. Валидатор предупреждает, если ключевое поле пусто, а объяснения нет.

Пример из текущего набора: масса Солнца оставлена `null`, потому что NASA Science публикует её только как сравнение «более 330 000 Земель». Сравнение — не измерение, и выводить из него число означало бы его придумать.

---

## 3. Источники

| Источник | Использование | Приоритет |
|---|---|---|
| **NASA/JPL Horizons** | орбиты, положения, векторы, валидация | MVP |
| **NASA Science (Solar System)** | проверенные справочные величины | MVP |
| **NASA Planetary Data System (PDS)** | научные данные миссий, изображения | MVP / далее |
| **NASA 3D Resources** | модели и часть текстур | MVP |
| **NASA SDO / SVS** | Солнце: изображения и визуализации | MVP |
| **ESA Solar Orbiter** | Солнце: детализация поверхности, референсы | MVP (референс) |
| **NASA Images** | поисковая медиатека | вспомогательно |
| **JPL NAIF / SPICE** | высокоточная геометрия, precompute | следующий уровень |
| **ESA Planetary Science Archive** | данные миссий ESA | далее |
| **ESA ESASky / Gaia** | небесные каталоги | будущее, вне MVP |

> Права на медиа у NASA и ESA **разные**. Правило «всё с nasa.gov — public domain» слишком грубое для production. См. [06-assets-licensing.md](06-assets-licensing.md).

---

## 4. Пайплайн получения данных

```text
   JPL Horizons / NASA Science
              │
              ▼
   получение данных                 (вручную/по расписанию, НЕ из браузера)
              │
              ▼
   data/raw-snapshots/*.raw.json    сырой ответ + метаданные запроса
              │
              ▼
   src/data/ingestion/normalize.ts  приведение единиц, вывод провенанса
              │
              ▼
   scripts/validate-data.ts         zod + доменные проверки
              │
              ▼
   src/data/bodies/*.json           нормализованный, версионированный, в git
              │
              ▼
   CDN / bundle → frontend
```

### Почему не из браузера

```text
Browser → JPL API на каждой загрузке страницы   ← НЕ ДЕЛАТЬ
```

Причины: CORS-политика сервиса, требование выполнять запросы по одному, best-effort доступность, возможные изменения формата ответа. Плюс офлайн-снапшот даёт воспроизводимость и хранит provenance. См. [ADR-0004](adr/0004-offline-ephemeris-sync.md).

---

## 5. Валидация

Валидатор запускается в CI и падает при любом из условий:

- [ ] Поле имеет значение, но нет соответствующей записи `provenance`.
- [ ] `orbit` содержит элементы, но `epoch` или `referenceFrame` пусты.
- [ ] `satellites.knownCount` задан без `knownCountAsOf`.
- [ ] `parentId` ссылается на несуществующее тело или образует цикл.
- [ ] `featured` содержит id, отсутствующий в наборе тел.
- [ ] Физически невозможные значения: отрицательный радиус/масса, `eccentricity` вне `[0, 1)` для замкнутых орбит, `inclinationDeg` вне `[0, 180]`.
- [ ] Расхождение с эталонным значением из Horizons больше допуска (по умолчанию 1% для радиусов и больших полуосей) — предупреждение, для ключевых тел MVP — ошибка.
- [ ] `retrievedAt` старше 24 месяцев для полей, которые могут обновляться (число спутников, эфемериды).

---

## 6. Версионирование данных

```text
src/data/bodies/           текущий нормализованный набор (в git)
data/raw-snapshots/        сырые ответы — версионируются в git
docs/reports/opus/         отчёт по каждому обновлению набора данных
```

Каждое обновление набора данных:

1. Отдельная ветка `data/<что-обновляется>`.
2. Diff по JSON прикладывается к PR — изменение научной величины должно быть видно человеку.
3. Обновление `retrievedAt` и `provenance`.
4. Чекпоинт перед обновлением: `scripts/checkpoint.ps1 -Name "pre-data-sync-<дата>"`.

---

## 7. Эфемериды и движение

Для MVP достаточно **кеплеровской аппроксимации** по орбитальным элементам с фиксированной эпохой: она даёт визуально корректное движение и не требует онлайн-запросов.

```text
orbital elements + epoch + t  →  Kepler solver  →  позиция в Scientific Space
                                                          ↓
                                                  CoordinateMapper
                                                          ↓
                                                  Presentation Space
```

Точность кеплеровского приближения **явно ограничена** и это фиксируется в UI (подпись «положения приблизительные»). Переход на SPICE-точность — отдельная фаза после MVP, не блокирует релиз.
