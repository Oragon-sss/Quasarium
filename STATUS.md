# STATUS — где проект прямо сейчас

> **Это единственная страница, которую Product Director должен открывать, чтобы понять состояние проекта.**
> Обновляется Codex в конце каждой фазы и после каждого решения Product Director.
> Последнее обновление: **2026-10-08 · этап 5 Codex, итерация 2**

---

## Сейчас

| | |
|---|---|
| **Текущая фаза** | этап 5: длинный прогон и анализ удерживаемой памяти |
| **Следующая фаза** | контроль без Playwright UtilityScript/Network-agent, затем LOD/KTX2 и оставшиеся научные карты |
| **Что делает Codex** | [отчёт heap](docs/reports/codex/stage-05-heap/report.md): 720 циклов, DOM/listeners/backing storage стабильны; прирост снимков преимущественно V8 code и browser/DevTools records, обычные object/closure почти неизменны. Общий heap всё ещё монотонен, критерий памяти открыт. App bundle и прежний закрытый [Sites](https://quasarium.orionelz.chatgpt.site) не менялись. Финальный CI точного SHA проверяется при сдаче и фиксируется во втором мозге. Прежняя итерация baseline принята: GitHub 92f0626, все 28 тегов, Actions 37736072710 success |
| **Роль Opus / Kimi** | их решения и задания сохранены как спецификации; отдельного подключения больше не требуется |
| **Что нужно от Product Director** | оценить первую рабочую сцену; микс `A+C+J` и `01+08+10` утверждён 2026-10-04 |
| **Код приложения** | три масштаба, Sun, окружение и орбиты; шесть карт с источниками/ограничениями; AssetManager, поиск и mobile-панели; отдельные художественные кольца Сатурна/Урана с геометрическими тенями; остальные поверхности художественные |
| **Последняя контрольная точка** | актуальный тег и архив — в [CHECKPOINTS.md](CHECKPOINTS.md) |
| **Бэкапы** | исходная точка этапа сохранена; восстановление проверено для последнего архива, существовавшего до передачи проекта, а не для всех новых архивов |

### Что уже можно запустить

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
| `pnpm test` | ✅ 168 тестов (134 unit + 34 integration) |
| `pnpm test:diagnostics` · `pnpm lint:diagnostics` | ✅ тест heap-анализатора и отдельный lint скриптов; добавлены в verify/CI |
| `pnpm test:e2e` | ✅ предыдущий точный SHA 92f0626: локальный/CI 35 passed, 1 прежний объявленный mobile-skip. App bundle неизменен; CI текущего итогового SHA проверяется при сдаче |
| `pnpm build` | ✅ ~299 КБ gzip суммарно при бюджете 4 МБ; предупреждение о крупном Three.js chunk сохраняется |
| `pnpm check:assets` · `pnpm check:data` | ✅ и **доказано**, что падают на нарушениях |

### Проверка принятия проекта · 2026-09-13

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
| 11 | Performance hardening | Codex | 🟡 GPU-утечка исправлена; 720-cycle heap анализ отделил code/DevTools от обычных объектов. Плато общего heap, реальный телефон/сеть и LOD остаются открытыми |
| 12 | Tests · accessibility | Codex | ⬜ |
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
