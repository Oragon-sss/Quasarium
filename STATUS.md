# STATUS — где проект прямо сейчас

> **Это единственная страница, которую Product Director должен открывать, чтобы понять состояние проекта.**
> Обновляется Codex в конце каждой фазы и после каждого решения Product Director.
> Последнее обновление: **2026-10-16 · style-01, иллюстративная проба**

---

## Сейчас

**Публикация: Sites 17 succeeded**, source `b11f8bc0a42967218c2fd9da3202916e5f0a4dc6`, закрытый https://quasarium.orionelz.chatgpt.site/earth/detail. Иллюстрация/исходная карта сравниваются переключателем «Вид». Финальный e2e **28 passed без skips/retries**, 224 app + 2 diagnostic, production QA 8 экранов. Полный checkpoint и точный GitHub CI проверяются перед сдачей. Старый вид не удалён; окончательное направление ждёт отзыва.

**Актуально:** [style-01](docs/reports/codex/style-01-illustrated/report.md) — по новому запросу владельца пробуем минималистичные, слегка мультяшные Землю и Луну. Переключатель «Вид» возвращает исходную карту без смены камеры/сцены; художественные цвета/свет/облака помечены, UV/источники сохранены. Проба включена по умолчанию в continuous; Солнце A+C+J и фон 01+08+10 прежние. Verify 224 app + 2 diagnostic, production QA 8 экранов; финальный e2e/публикация/checkpoint/CI завершаются. Следующий шаг — отзыв о стиле, затем плавность/память, не новые тела.

Предыдущая навигация полностью сохранена: main `27caa65e7778d2450ff7f92998615d1b9a8298f3`, 40 cp/* тегов, cp/20261015-1619-continuous-03-layout-stable; Actions **38741797270 completed/success**, 24 e2e passed. Старые пометки pending ниже исторические, финальный CI был успешен.

### История continuous-03

**Финальная публикация исправления: Sites 16 succeeded**, source `93aa204421b8f6ba9dbdbfa57db1dd2260552236`, тот же закрытый https://quasarium.orionelz.chatgpt.site, 0 внешних посетителей. 219 app + 2 diagnostic, повторный e2e 24 passed без skips/retries; production QA переснят и проверен. Новый checkpoint и новый точный CI — перед сдачей; первый failed run сохранён ниже как история.

Дополнение continuous-03: CI 38739290364 на f841c77 завершился failure (23 pass/1 failed mobile wheel): hover wrap мог повторно менять auto-frame. Исправление приложения — одно измерение в layout effect после явного выбора, без последующего пересчёта расстояния от hover/RO; повторные выборы также синхронизированы. Новый verify **219 app + 2 diagnostic**, полный локальный e2e **24 passed без retries**. Production QA/повторная публикация и новый checkpoint завершаются; прежние Sites 15 и первый checkpoint сохранены, не финальная успешная точка.

Публикация **Sites 15 succeeded**, source `676e929fce29a4b5d1d2410c3343fbf91da2c90a`, прежний закрытый https://quasarium.orionelz.chatgpt.site. Финальный e2e **24 passed**, без skips/retries; production QA 10 экранов + мобильное меню (11 PNG). Checkpoint и точный CI проверяются перед сдачей.

**Актуально:** [continuous-03: навигация](docs/reports/codex/continuous-03-navigation/report.md). Меню/поиск/canvas/keyboard/tools используют прямой выбор тела; обзор Земля—Луна — отдельная кнопка. Луна вложена под Землю, breadcrumbs/selected-state согласованы. Исправлена разница первого/повторного кадрирования по footer; ручная камера сохраняется. Verify 218 app + 2 diagnostic; финальная браузерная проверка/публикация/checkpoint выполняются. Следующий блок: плавность и память постоянной сцены, не новые тела.

Предыдущий continuous-02 полностью сохранён: main `9bd1aef089aa7c22f7c7a4cf1b9bbc05f6ccca59`, 38 тегов, checkpoint cp/20261009-1556-continuous-02-labels. Actions 37933457570 completed/success именно для этого SHA, 22 e2e passed. Старые формулировки «выполняется» ниже уточнены этим итогом.

### История continuous-01/02

Публикация continuous-02: **Sites 14 succeeded**, source `fac1021afd0dcdaafddaa9217e390d02a61b9044`, https://quasarium.orionelz.chatgpt.site; доступ закрытый, 0 внешних посетителей. Контрольная точка и точный GitHub CI проверяются перед сдачей.

**Актуальный блок:** [continuous-02: подписи](docs/reports/codex/continuous-02-labels/report.md). Общий мир из Солнца, Земли и Луны сохранён; названия разнесены, обходят тела/статус/footer, focused-имя не дублируется. Владелец положительно оценил continuous-01 и разрешил продолжение. 209 app + 2 diagnostic, 22 e2e passed, 8 production экранов проверены. Публикация/checkpoint и точный GitHub gate финализируются. Далее: единый выбор/иерархия меню и адресный контроль памяти, не расширение числа тел.

Предыдущий блок continuous-01: **Sites 13 succeeded**, source `26f45d7e6833a0bd00a4a870c0979bce47719c97`; checkpoint cp/20261009-1521-continuous-01-sun-earth-moon, main `4dd5a26214266b34ead56cc20c99575269f4e27f`, все 37 тегов сверены. Actions 37929518973 completed/success для этого SHA, 20 e2e passed. Прежние строки о выполняющейся проверке ниже исторические и уточнены этим итогом.

**Актуальное состояние 2026-10-09:** по прямому решению владельца реализован [непрерывный прототип](docs/reports/codex/continuous-01-sun-earth-moon/report.md) только Солнца, Земли и Луны. Группы/размеры/координаты не заменяются при выборе; камера и LOD адаптируются. Все 26 научных записей сохранены. Verify: 204 + 2 diagnostic; новый e2e-набор 20 desktop/mobile. Production QA 8 экранов без JS-ошибок. Публикация/checkpoint/GitHub gate финализируются; следующий шаг — ручной отзыв о непрерывной навигации и размещение подписей. Таблица старого блока камеры ниже оставлена как история, не описание текущей архитектуры.

### История блока камеры до постоянного прототипа

| | |
|---|---|
| **Текущая фаза** | пользовательские исправления, блок 1: вращение камеры и wheel zoom в прежних трёх планах |
| **Следующая фаза** | общий план крупнее и читаемые подписи, затем единая навигация/вложенные спутники/темп/материалы. KTX2 integration, общая память, physical mobile и ручная приёмка открыты |
| **Что делает Codex** | [отчёт камеры](docs/reports/codex/user-fixes-01-camera/report.md): spherical drag/zoom, frustum вместо смещённого pivot, пороги/защита wheel burst, reset, touch gestures, LOD учитывает zoom; ползунок карты удалён по прямому дополнению владельца. 190 unit/integration + 2 diagnostic, 49 e2e / 1 прежний skip; production QA без slider. Авторский файл сохранён, UX-01…10 в реестре; план утверждён. Sites 12 succeeded, точный GitHub CI проверяется перед сдачей. Предыдущий KTX2-пилот принят: main 1b9f36b, 32 тега, Actions 37901557384 success, не внедрён |
| **Роль Opus / Kimi** | их решения и задания сохранены как спецификации; отдельного подключения больше не требуется |
| **Что нужно от Product Director** | первый отзыв по v9 получен; после новой публикации повторно проверить drag/zoom и reset. [Инструкция](docs/17-user-testing.md), [реестр](docs/USER-TESTING.md). Остальные замечания не объявлены исправленными; финальная приёмка перед RC остаётся обязательной. Микс `A+C+J` / `01+08+10` сохранён |
| **Код приложения** | три масштаба, Sun, окружение и орбиты; шесть карт с источниками/ограничениями; AssetManager, поиск и mobile-панели; отдельные художественные кольца Сатурна/Урана с геометрическими тенями; остальные поверхности художественные |
| **Последняя контрольная точка** | актуальный тег и архив — в [CHECKPOINTS.md](CHECKPOINTS.md) |
| **Бэкапы** | исходная точка этапа сохранена; восстановление проверено для последнего архива, существовавшего до передачи проекта, а не для всех новых архивов |

### Что уже можно запустить

Закрытый Sites обновлён до **версии 12**, source `13fd14d25c3957817448e6f59ab01b88e50f0dfe`, native succeeded: https://quasarium.orionelz.chatgpt.site. Камера drag/wheel, reset и удаление ползунка карты по дополнительной просьбе владельца. 190 тестов приложения + 2 diagnostics, финальный локальный e2e 49 passed / 1 прежний skip. Один владелец / 0 внешних посетителей, аудитория не расширена. Отзыв по v9 получен, повторная приёмка ещё не подтверждена. Научные карты/UV/источники прежние.

```bash
pnpm install
```

```bash
pnpm dev
```

| Проверка | Состояние |
|---|---|
| `pnpm typecheck` | ✅ чисто, `strict` без исключений |
| `pnpm lint` | ✅ чисто |
| `pnpm test` | ✅ 190 тестов (143 unit + 47 integration) |
| `pnpm test:diagnostics` · `pnpm lint:diagnostics` | ✅ 2 теста heap-анализатора и отдельный lint скриптов, включая минимальный CDP; verify/CI |
| `pnpm test:e2e` | ✅ финальный локальный прогон 49 passed / 1 прежний объявленный mobile-skip, без retries; 12 новых camera сценариев. Точный GitHub CI проверяется перед сдачей |
| `pnpm build` | ✅ ~299 КБ gzip суммарно при бюджете 4 МБ; предупреждение о крупном Three.js chunk сохраняется |
| `pnpm check:assets` · `pnpm check:data` | ✅ и **доказано**, что падают на нарушениях |

### Проверка принятия проекта · 2026-09-13

Дополнение к блоку камеры: GitHub run 37906483330 на `e88bfb0` завершился failure: 47 e2e passed / 1 skip / 2 mobile timeouts на 30 s. Оптимизирован тестовый wheel burst, два длинных сценария получили 90 s без ослабления проверок. Адресный повтор: typecheck/lint и 12 camera e2e passed, 30.8 s, без retries. Приложение/Sites 11 неизменны. GitHub gate остаётся открыт до success нового итогового SHA.

| Проверка | Результат |
|---|---|
| Целостность архивов | ✅ 11 существовавших архивов прошли SHA-256 и проверку состава |
| Восстановление последнего архива | ✅ отдельная копия создана без изменения рабочей папки |
| Сборка восстановленной копии | ✅ production-сборка прошла |
| Тесты восстановленной копии | ✅ 135 из 135 |
| Новая исходная точка Codex | ✅ тег и проверенный ZIP созданы |
| Sites | зарегистрирован 2026-10-04; тот же project_id сохраняется в .openai/hosting.json, результат публикации — в отчёте этапа 3 |

---

## Решения Product Director

| Дата | Вопрос | Решение | Следствие |
|---|---|---|---|
| 2026-08-20 | Q1 · удалённый репозиторий | **не подключаем** | ZIP-архивы — единственная защита вне репозитория; дисциплина чекпоинтов стала обязательной |
| 2026-10-04 | Q1 · новое прямое указание | **GitHub обязателен после каждого этапа** | отменяет прежний запрет; закрытый Oragon-sss/Quasarium, проверка SHA, всех cp/* тегов и Actions |
| 2026-10-04 | визуальное направление | **Солнце A+C+J; окружение 01+08+10** | этап 3 разблокирован; финальная визуальная приёмка отдельно |
| 2026-10-08 | ручная пользовательская проверка | **владелец лично проходит сайт и отмечает баги/неудобства** | отдельный этап 12a перед RC: замечания → исправления → повторная проверка → явное подтверждение; ранний проход возможен сейчас |
| 2026-08-20 | Q3 · визуальный референс | **передан, 8 изображений** | REF-01 — эталон сцены, REF-02…08 — эталоны UI. Добавлены требования: градиент как среда интерфейса + прозрачные панели. Разбор: [docs/16](docs/16-visual-reference.md) |

Полностью — [docs/DECISION-LOG.md](docs/DECISION-LOG.md).

## Открыто, но не блокирует

| # | Вопрос | Состояние |
|---|---|---|
| 🟡 Q2 | Второй физический носитель для архивов | GitHub уже защищает исходники вне D:, но тяжёлые assets/source и ZIP остаются локальными |
| 🟢 Q4–Q9 | язык интерфейса, хостинг, монетизация, глубина каталога, точность положений | работают допущения, ничего не задерживают |

---

## Прогресс по фазам

| # | Фаза | Ответственный | Статус |
|---:|---|---|---|
| 0 | Documentation & Foundation | Opus | ✅ **DONE** · `cp/20260820-2020-phase-00-complete` |
| 1 | Repository bootstrap | Opus | ✅ **DONE** · [отчёт](docs/reports/opus/phase-01-bootstrap-2026-08-20.md) |
| 2 | Visual discovery | Codex | ✅ микс утверждён 2026-10-04 |
| 3 | Scientific data foundation | Opus | ✅ **DONE** · [отчёт](docs/reports/opus/phase-03-data-2026-08-21.md) |
| 4 | Engine · camera · scale | Opus | ✅ **DONE** · [отчёт](docs/reports/opus/phase-04-engine-2026-08-21.md) |
| 5 | AssetManager · LOD | Codex | 🟡 WebP, аренды/освобождение, три ступени; KTX2 и полная приёмка ещё впереди |
| 6 | Solar System scene | Codex | 🟡 первая procedural-сцена готова; финальная приёмка и реальные mobile-GPU замеры впереди |
| 7 | Planet System scenes | Codex | ⬜ |
| 8 | Body Detail · Inspector | Codex | ⬜ |
| 9 | Menu · search · mobile | Codex | 🟡 поиск по всему текущему каталогу и mobile-панели работают; финальный дизайн/приёмка впереди |
| 10 | Visual polish | Codex | ⬜ |
| 11 | Performance hardening | Codex | 🟡 GPU-утечка исправлена; 900-cycle минимальный CDP исключил UtilityScript/Inspector records. Поздний heap немонотонен, но полного плато нет; реальные устройства/сеть и LOD впереди |
| 12 | Tests · accessibility | Codex | ⬜ |
| 12a | Ручная пользовательская проверка | Product Director + Codex | 🟡 план и реестр готовы; личный проход ещё не проводился/не подтверждён |
| 13 | Release candidate | Codex + Product Director | ⬜ |

Подробные критерии приёмки каждой фазы — [docs/12-roadmap.md](docs/12-roadmap.md).

---

## Очередь заданий

Задания Opus и Kimi ниже сохраняются как проверяемые спецификации. С 2026-09-13 их реализацию продолжает Codex.

### Kimi K3

| ID | Задание | Статус |
|---|---|---|
| [K-001](docs/tasks/kimi/K-001-visual-direction-tokens.md) | Visual direction + design tokens | `TECHNICAL DONE / AWAITING VISUAL REVIEW` |
| [K-002](docs/tasks/kimi/K-002-sun-concepts.md) | 10 вариантов Солнца | `CONCEPT GATE READY` |
| [K-003](docs/tasks/kimi/K-003-menu-wallpapers.md) | 10 чистых wallpapers | `CONCEPT GATE READY` |
| [K-004](docs/tasks/kimi/K-004-ui-compositions.md) | UI-композиции | `CONCEPT GATE READY` |
| [K-005](docs/tasks/kimi/K-005-sun-shader.md) | Production-шейдер Солнца | `FIRST IMPLEMENTATION` — выбранный микс реализован; финальные критерии ещё не закрыты |

### Opus 5

| ID | Задание | Статус |
|---|---|---|
| [O-001](docs/tasks/opus/O-001-documentation-foundation.md) | Документация и правила | `DONE` |
| [O-002](docs/tasks/opus/O-002-repository-bootstrap.md) | Bootstrap репозитория | `DONE` |
| [O-003](docs/tasks/opus/O-003-data-foundation.md) | Схема и научные данные | `DONE` |
| [O-004](docs/tasks/opus/O-004-engine-scale-camera.md) | Движок: масштабы и камера | `DONE` |

---

## Приёмка работы Kimi

| Задание | Сдано | Вердикт Opus | Решение Product Director |
|---|---|---|---|
| — | — | — | — |

Заполняется по мере сдачи. Вердикты — в [docs/reports/opus/](docs/reports/opus/), отчёты Kimi — в [docs/reports/kimi/](docs/reports/kimi/).

---

## Здоровье защиты работы

| Уровень | Состояние | Проверено |
|---|---|---|
| L1 · git | ветка `main`, история непрерывна; закрытый GitHub Oragon-sss/Quasarium | 2026-10-04 |
| L2 · теги и журнал | актуальные точки в CHECKPOINTS.md; сверка тегов с GitHub обязательна | 2026-10-04 |
| L3 · ZIP-архивы | подписанные архивы и SHA-256 в backups/BACKUP-LOG.md | 2026-10-04 |
| Восстановление | пройдено: история читается, сборка и 135 тестов проходят | 2026-09-13 |
| **Остающийся риск** | ZIP и assets/source на D:; GitHub защищает только включённые в Git файлы | 2026-10-04 |

Следующая проверка восстановления: **перед стартом фазы 6** или до 2026-09-27.

---

## Как это отслеживать самому

| Вопрос | Где смотреть |
|---|---|
| Где проект в целом | **этот файл** |
| Что уже зафиксировано и к чему можно вернуться | [CHECKPOINTS.md](CHECKPOINTS.md) |
| Что будет дальше и по каким критериям принимается | [docs/12-roadmap.md](docs/12-roadmap.md) |
| Кто над чем работает сейчас | [docs/tasks/README.md](docs/tasks/README.md) |
| Что именно сделано в фазе, с цифрами | [docs/reports/](docs/reports/) |
| Почему принято то или иное решение | [docs/DECISION-LOG.md](docs/DECISION-LOG.md) и [docs/adr/](docs/adr/) |
| Техническая история изменений | `git log --oneline`, `git tag -l` |
| Состояние архивов | [backups/BACKUP-LOG.md](backups/BACKUP-LOG.md) |

Быстрая проверка из терминала:

```bash
git log --oneline -10
```

```bash
powershell -ExecutionPolicy Bypass -File scripts/verify-backups.ps1
```
