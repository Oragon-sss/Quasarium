# 04 · Архитектура

2026-10-15: активный прототип использует `EngineFacade.selectBody` для прямого выбора тела независимо от UI-входа. `enterPlanetSystem` — отдельное намерение обзора; URL `/earth` не переименован. После явного выбора auto-frame уточняется по измеренным insets, после ручного drag/zoom отключается. См. [continuous-03](reports/codex/continuous-03-navigation/report.md).

Актуальное дополнение 2026-10-09: [ADR-0007](adr/0007-continuous-three-body-prototype.md). Поставляемый прототип использует постоянную сцену Солнце–Земля–Луна; прежние три масштаба ниже сохранены как историческая архитектура и совместимый код, не описание текущей замены сцен.

> Владелец: **Claude Opus 5**. Изменения — через ADR.

---

## 1. Стек

| Слой | Выбор | Почему |
|---|---|---|
| Язык | TypeScript, `strict: true` | контракт между двумя агентами держится на типах |
| UI | React + Vite | быстрый dev-цикл, screenshot-driven итерации Kimi |
| 3D | Three.js | зрелые `LOD`, `GLTFLoader`, `KTX2Loader`, `InstancedMesh` |
| Мост | React Three Fiber (+ drei выборочно) | декларативная сцена, но с прямым доступом к Three |
| Состояние | zustand | вне React-рендера, безопасно для frame loop |
| Тесты | Vitest + Playwright | unit/integration + e2e/visual regression |
| Пакетный менеджер | pnpm | скорость, строгий node_modules |

Обоснование: [ADR-0002](adr/0002-stack-choice.md).

---

## 2. Слои

```text
┌─────────────────────────────────────────────────────────┐
│  components/   UI-слой (React)               ← Kimi     │
│  панели · inspector · поиск · breadcrumbs · mobile      │
└───────────────────────┬─────────────────────────────────┘
                        │ только через Engine Facade
┌───────────────────────▼─────────────────────────────────┐
│  visual/       Презентация сцены (R3F)       ← Kimi     │
│  Солнце · планеты · спутники · шейдеры · фон · орбиты   │
└───────────────────────┬─────────────────────────────────┘
                        │ читает ObjectRegistry, не мутирует
┌───────────────────────▼─────────────────────────────────┐
│  core/         Движок                        ← Opus     │
│  SceneManager · CameraController · CoordinateMapper     │
│  LODManager · AssetManager · ObjectRegistry · Input     │
└───────────────────────┬─────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────┐
│  data/         Научные данные                ← Opus     │
│  schema · bodies · ephemeris · ingestion · provenance   │
└─────────────────────────────────────────────────────────┘
```

**Правило направления зависимостей:** стрелки идут только вниз. `core/` ничего не знает про React-компоненты. `data/` ничего не знает про Three.js.

---

## 3. Файловая структура

```text
src/
├── app/
│   ├── routes/              роутинг и восстановление состояния из URL
│   └── providers/           провайдеры контекста, error boundary
│
├── core/                    ← OPUS OWNS
│   ├── engine/              SceneManager, EngineFacade, ObjectRegistry
│   ├── camera/              CameraController, transitions, framing
│   ├── scale/               CoordinateMapper, ScaleStateMachine
│   ├── lod/                 LODManager, screen-space метрики
│   ├── assets/              AssetManager, cache, refcount, disposal
│   ├── interaction/         raycasting, hit targets, hover/select
│   └── performance/         инструментирование, adaptive quality
│
├── data/                    ← OPUS OWNS
│   ├── schema/              zod-схемы CelestialBody и производных
│   ├── bodies/              нормализованный JSON по телам
│   ├── ephemeris/           орбитальные элементы и снапшоты
│   ├── ingestion/           sync-скрипты, normalizer, validator
│   └── provenance/          источники и даты обращения
│
├── visual/                  ← KIMI OWNS
│   ├── sun/                 слои Солнца, пресеты
│   ├── planets/             материалы планет
│   ├── moons/               материалы спутников
│   ├── shaders/             GLSL
│   ├── materials/           общие материалы
│   ├── effects/             bloom, postprocessing
│   ├── background/          туманность, звёзды
│   └── orbits/              отрисовка орбит
│
├── components/              ← KIMI OWNS, API review by Opus
│   ├── navigation/
│   ├── inspector/
│   ├── search/
│   ├── breadcrumbs/
│   └── mobile/
│
├── styles/                  ← KIMI OWNS (design tokens)
└── tests/                   ← OPUS OWNS
```

**Границы владения — жёсткие.** PR, трогающий чужой каталог, требует review владельца. Это не бюрократия: это единственный способ, которым два агента могут работать параллельно, не ломая друг друга.

---

## 4. Engine Facade — единственный вход из UI

UI **никогда** не двигает камеру и не трогает Three.js-объекты напрямую.

```ts
interface EngineFacade {
  // навигация
  focusObject(id: BodyId): Promise<void>;
  enterPlanetSystem(id: BodyId): Promise<void>;
  enterBodyDetail(id: BodyId): Promise<void>;
  zoomOut(): Promise<void>;
  resetView(): Promise<void>;

  // состояние (read-only снимок для UI)
  getScaleLevel(): ScaleLevel;          // SOLAR_SYSTEM | PLANET_SYSTEM | BODY_DETAIL
  getFocusedId(): BodyId | null;
  getPath(): BodyId[];                  // для breadcrumbs

  // подписка
  subscribe(listener: (s: EngineState) => void): Unsubscribe;
}
```

Это позволяет Kimi сколько угодно переделывать кнопки, панели и переходы, не разрушая state machine, и позволяет мне менять внутренности движка, не ломая UI.

**Все методы навигации асинхронны и идемпотентны:** повторный вызов во время анимации не ставит вторую анимацию в очередь, а перенацеливает текущую.

Уточнение реализации Codex, 2026-10-09: текущий контракт `src/core/engine/EngineFacade.ts` объединяет read-only сведения в `getState()`. Добавлены синхронные намерения `rotateCamera(dx, dy)`, `zoomCamera(pixels, candidateId?)`, `resetCamera()`. Drag/delta нормализует Canvas input; facade обновляет целевой view только на событиях, CameraRig сглаживает spherical refs в кадре. Это не прямой доступ UI к Three.js и не четвёртый масштаб. Insets смещают frustum, pivot остаётся центром тела; колесо следует той же route state machine, с защитой burst на границах. Ракурс не сериализуется в URL, scale/focus маршрутизации сохраняются.

---

## 5. CoordinateMapper

Ядро решения «Scientific ≠ Presentation».

```ts
interface CoordinateMapper {
  // позиция тела в координатах сцены для текущего уровня масштаба
  toScene(pos: ScientificPosition, level: ScaleLevel): Vector3;

  // визуальный радиус (может быть намеренно увеличен)
  toSceneRadius(radiusKm: number, level: ScaleLevel): number;

  // обратное преобразование — для подписей «реальное расстояние»
  toScientific(pos: Vector3, level: ScaleLevel): ScientificPosition;

  // коэффициент искажения — UI обязан его показывать пользователю
  getDistortion(level: ScaleLevel): { distanceFactor: number; sizeFactor: number };
}
```

**Инварианты:**

1. Ни один компонент, кроме маппера, не хранит «уже пересчитанные» координаты.
2. `getDistortion()` возвращает честные коэффициенты; если расстояния сжаты — интерфейс это подписывает.
3. Смена уровня масштаба меняет коэффициенты, но не исходные научные данные.

Подробно: [ADR-0001](adr/0001-scientific-vs-presentation-space.md).

---

## 6. AssetManager

```text
request(assetId, quality)
        ↓
cache lookup ────hit───▶ increment refcount ──▶ return
        │ miss
        ▼
deduplicate concurrent load     (два запроса одного ассета = одна загрузка)
        ▼
load low → medium → high        (прогрессивно, чтобы объект был виден сразу)
        ▼
register in cache + refcount
        ▼
decrement on unmount → dispose() when refcount == 0 и прошёл grace period
```

**Жёсткие требования:**

1. Каждая texture / geometry / material / render target имеет путь до `dispose()`. Ресурсы, полученные через `GLTFLoader`, не освобождаются сами — освобождение явное.
2. Fallback обязателен: не загрузилась 4K — остаёмся на 2K, не загрузилась 2K — на 1K, не загрузилась 1K — процедурный placeholder. Пользователь никогда не видит «дыру».
3. Grace period перед disposal (~5 с), чтобы цикл `Earth → Moon → Earth` не вызывал повторную загрузку.
4. Тест: 20 циклов входа-выхода в тело не увеличивают JS heap и оценку GPU-памяти монотонно.

---

## 7. LODManager

Основная метрика — **проецируемый диаметр объекта в пикселях**, а не дистанция.

| Диаметр на экране | Режим |
|---:|---|
| ≥ 220 px | Hero — максимальная детализация, атмосфера, облака |
| 80–219 px | High |
| 24–79 px | Medium |
| 6–23 px | Mesh-lite / sprite |
| < 6 px | Point / marker |

Гистерезис 10–20% против мигания у границы. **Это проектные стартовые значения**, подлежащие проверке профилированием; изменение фиксируется ADR.

**Визуальный размер и hit target — разные вещи.** Планета может занимать 5 px, но иметь невидимую зону нажатия 24–32 CSS px. Иначе в общем виде системы невозможно никуда попасть.

Подробно: [ADR-0003](adr/0003-screen-space-lod.md).

---

## 8. Взаимодействие (interaction)

```text
pointer event
    ↓
raycast по упрощённым коллайдерам (сферы), не по видимой геометрии
    ↓
расширение попадания до min hit target в CSS px
    ↓
разрешение конфликтов: ближе к центру курсора → выше приоритет,
                        при равенстве — меньший объект выигрывает
    ↓
hover / select → EngineFacade
```

Клавиатура — равноправный способ навигации, а не «дополнительная возможность». См. [08-accessibility.md](08-accessibility.md).

---

## 9. Правила производительности в R3F

1. **Никакого `setState` в `useFrame`.** Быстро меняющиеся значения живут в `useRef` / zustand-store с прямой подпиской.
2. Геометрия и материалы переиспользуются; повторяющиеся объекты — через `InstancedMesh`.
3. Никакого бессмысленного mount/unmount тяжёлых узлов при смене масштаба — узлы переиспользуются.
4. Adaptive quality: при просадке FPS деградация идёт по фиксированной лестнице ([07-performance.md](07-performance.md)), а не «всё в low-poly».

---

## 10. Обработка отказов

| Отказ | Поведение |
|---|---|
| WebGL недоступен | `FALLBACK_2D`, полная информация остаётся доступной |
| WebGL context lost | попытка восстановления, при неудаче — `FALLBACK_2D` с уведомлением |
| Ассет не загрузился | понижение качества, без ошибки в лицо пользователю |
| Данные тела повреждены | тело скрыто из сцены, запись в консоль разработчика, тест падает в CI |
| Ошибка в React-дереве | error boundary на уровне панели, а не всего приложения |
