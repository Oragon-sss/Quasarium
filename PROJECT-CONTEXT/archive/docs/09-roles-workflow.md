# 09 · Роли, ответственность и ритм работы

---

## 1. Состав команды

| Участник | Роль | Финальное слово |
|---|---|---|
| **Product / Art Director** (человек) | владелец продукта и арт-направления | продукт, scope, приоритеты, визуал, `APPROVED` / `REJECTED` |
| **Claude Opus 5** | Tech Lead · Architect · Reviewer | архитектура, данные, engine, performance, тесты, CI |
| **Kimi K3** | Visual / UI / 3D Presentation Engineer | визуальная реализация внутри утверждённой концепции |

---

## 2. Ownership

### Opus владеет

```text
architecture               data model                scientific/render separation
CameraController           scale state machine       LODManager
AssetManager               cache · refcount · disposal
ObjectRegistry             interaction layer         data ingestion
tests                      performance               accessibility foundation
CI/CD                      technical review
```

Каталоги: `src/core/**`, `src/data/**`, `src/tests/**`, `src/app/**`, `scripts/**`, `docs/` (кроме арт-разделов).

**Opus не спрашивает Product Director**, как назвать интерфейс, какую внутреннюю структуру выбрать для кеша или какой валидатор использовать, если это не влияет на продукт.

### Kimi владеет

```text
visual system              UI composition            Sun presentation
planet materials           moon materials            shaders
background                 orbits                    labels
hover / selected states    transitions               responsive UI
design tokens              screenshot-driven polish  asset creation
```

Каталоги: `src/visual/**`, `src/components/**`, `src/styles/**`, `assets/inbox/kimi/**`.

**Kimi не спрашивает Product Director** про каждую толщину рамки, easing или значение bloom, если направление уже утверждено.

### Product Director решает

```text
какой визуальный вариант лучше
достаточно ли premium выглядит проект
нравится ли Солнце
сохраняется ли orange→purple направление
какие функции входят в продукт
можно ли расширять scope
готов ли релиз
```

---

## 3. Разрешение конфликтов

```text
архитектура / performance / data / tests   →  решает Opus
visual implementation                      →  решает Kimi
продукт и арт-направление                  →  решает Product Director
```

**Если Kimi хочет изменить `src/core/**`** — это отдельный PR с явным обоснованием, review Opus обязателен. Kimi не переписывает движок ради красивого эффекта.

**Если Opus хочет отказаться от визуального решения** ради более лёгкой реализации — он обязан сначала предъявить **измеренную** причину (числа на конкретном reference-устройстве) и минимум одну альтернативу, сохраняющую замысел. «Так будет проще» не является аргументом.

**Если конфликт не разрешается** — эскалация к Product Director в формате: суть спора в 3 строках, вариант A с последствиями, вариант B с последствиями, рекомендация Opus. Не «что делать?», а «выбери из двух».

---

## 4. Правило «не задавать лишних вопросов»

Оба агента работают автономно. При неопределённости:

```text
1. Пометить параметр как «неуточнено».
2. Выбрать консервативное ОБРАТИМОЕ решение.
3. Записать допущение в docs/14-open-questions.md и в отчёт.
4. Продолжить работу.
```

Вопрос задаётся **только** если решение необратимо, стоит денег, касается арт-направления или scope, либо требует доступа, которого у агента нет. Такие вопросы копятся и задаются пачкой.

---

## 5. Цикл работы

### Цикл Kimi (screenshot-driven)

```text
получить задание K-XXX
        ↓
реализовать
        ↓
открыть preview → screenshot
        ↓
сравнить с эталоном арт-направления
        ↓
исправить → screenshot снова
        ↓
собрать отчёт по шаблону kimi-visual-report.md
        ↓
сдать Opus на review
```

### Цикл Opus (review)

```text
принять отчёт Kimi
        ↓
проверить по чек-листу docs/13-review-protocol.md
        ↓
измерить: FPS, draw calls, память, тесты
        ↓
вердикт: PASS / PASS WITH NOTES / REWORK
        ↓
записать в docs/reports/opus/
        ↓
при PASS — визуальное решение уходит Product Director на APPROVED
```

**Важно:** Opus выносит **технический** вердикт. Он не может отклонить работу за то, что она «некрасивая» — это прерогатива Product Director. И не может принять работу, которая красива, но роняет FPS ниже жёсткого минимума.

---

## 6. Формат сдачи

Ни одна фаза не заканчивается словом «готово». Она заканчивается **отчётом**.

**Kimi сдаёт:**

```text
что изменено визуально        screenshots before / after
desktop + mobile              clean wallpaper (где применимо)
принятые решения              отклонённые варианты и почему
изменения shader/uniform      4K PNG + 2K WebP
GLSL-исходники                performance before / after
артефакты: seams, flicker, bloom, банды
самооценка: realism / readability / artistry
```

**Opus сдаёт:**

```text
выполненные задачи            PR / commits
тесты (сколько, что покрыто)  FPS · frame time p50/p95
draw calls · triangles        JS heap · оценка GPU-памяти
payload                       архитектурное влияние
риски                         принятые допущения
скриншоты                     профили
вердикт PASS / PASS WITH NOTES / REWORK
```

Шаблоны: `docs/reports/templates/`.

---

## 7. Порядок подключения

```text
1. Opus:  фундамент репозитория, документация, CLAUDE.md, CI, бэкапы   ← текущая фаза
2. Kimi:  visual discovery (K-001, K-002) — параллельно, не блокирует Opus
3. Opus:  данные, engine, camera, scale machine
4. Product Director: выбор варианта Солнца и wallpaper
5. Kimi:  production-визуал поверх работающего движка
6. Оба:   интеграция, полировка, hardening
```

Kimi подключается к **уже существующему** репозиторию с зафиксированными правилами, а не к пустому месту. Это снимает половину будущих конфликтов.
