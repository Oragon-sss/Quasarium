# STATUS — где проект прямо сейчас

> **Это единственная страница, которую Product Director должен открывать, чтобы понять состояние проекта.**
> Обновляется Codex в конце каждой фазы и после каждого решения Product Director.
> Последнее обновление: **2026-09-15 · этап 2 Codex**

---

## Сейчас

| | |
|---|---|
| **Текущая фаза** | этап 2: концепции Солнца, окружения и UI готовы к выбору |
| **Следующая фаза** | этап 3 — выбранный procedural Sun и первая полноценная сцена |
| **Что делает Codex** | передал 10+10 вариантов и 5 UI-композиций; [экран выбора](docs/reports/codex/stage-02/review.html) |
| **Роль Opus / Kimi** | их решения и задания сохранены как спецификации; отдельного подключения больше не требуется |
| **Что нужно от Product Director** | выбрать Солнце и окружение; рекомендация `A+C+J` и `01+08+10`. Возврат REF-01…08 повысит точность, но не блокирует выбор |
| **Код приложения** | три масштаба работают end-to-end на реальных орбитах |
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
| `pnpm test` | ✅ 135 тестов (111 unit + 24 integration) |
| `pnpm test:e2e` | ✅ 12 в Microsoft Edge, PLAYWRIGHT_CHANNEL=msedge (+4 пропущено: мобильная навигация — фаза 9) |
| `pnpm build` | ✅ ~286 КБ gzip суммарно при бюджете 4 МБ |
| `pnpm check:assets` · `pnpm check:data` | ✅ и **доказано**, что падают на нарушениях |

### Проверка принятия проекта · 2026-09-13

| Проверка | Результат |
|---|---|
| Целостность архивов | ✅ 11 существовавших архивов прошли SHA-256 и проверку состава |
| Восстановление последнего архива | ✅ отдельная копия создана без изменения рабочей папки |
| Сборка восстановленной копии | ✅ production-сборка прошла |
| Тесты восстановленной копии | ✅ 135 из 135 |
| Новая исходная точка Codex | ✅ тег и проверенный ZIP созданы |
| Sites | ещё не зарегистрирован; регистрация будет выполнена перед первой публикацией |

---

## Решения Product Director

| Дата | Вопрос | Решение | Следствие |
|---|---|---|---|
| 2026-08-20 | Q1 · удалённый репозиторий | **не подключаем** | ZIP-архивы — единственная защита вне репозитория; дисциплина чекпоинтов стала обязательной |
| 2026-08-20 | Q3 · визуальный референс | **передан, 8 изображений** | REF-01 — эталон сцены, REF-02…08 — эталоны UI. Добавлены требования: градиент как среда интерфейса + прозрачные панели. Разбор: [docs/16](docs/16-visual-reference.md) |

Полностью — [docs/DECISION-LOG.md](docs/DECISION-LOG.md).

## Открыто, но не блокирует

| # | Вопрос | Состояние |
|---|---|---|
| 🟡 Q2 | Второй физический носитель для архивов | после решения по Q1 это единственный способ убрать единую точку отказа. Не требует ни интернета, ни учётной записи |
| 🟢 Q4–Q9 | язык интерфейса, хостинг, монетизация, глубина каталога, точность положений | работают допущения, ничего не задерживают |

---

## Прогресс по фазам

| # | Фаза | Ответственный | Статус |
|---:|---|---|---|
| 0 | Documentation & Foundation | Opus | ✅ **DONE** · `cp/20260820-2020-phase-00-complete` |
| 1 | Repository bootstrap | Opus | ✅ **DONE** · [отчёт](docs/reports/opus/phase-01-bootstrap-2026-08-20.md) |
| 2 | Visual discovery | Codex | 🟡 концепты готовы, ожидается выбор Product Director |
| 3 | Scientific data foundation | Opus | ✅ **DONE** · [отчёт](docs/reports/opus/phase-03-data-2026-08-21.md) |
| 4 | Engine · camera · scale | Opus | ✅ **DONE** · [отчёт](docs/reports/opus/phase-04-engine-2026-08-21.md) |
| 5 | AssetManager · LOD | Codex | ⬜ нужны настоящие ассеты |
| 6 | Solar System scene | Codex | ⬜ |
| 7 | Planet System scenes | Codex | ⬜ |
| 8 | Body Detail · Inspector | Codex | ⬜ |
| 9 | Menu · search · mobile | Codex | ⬜ |
| 10 | Visual polish | Codex | ⬜ |
| 11 | Performance hardening | Codex | ⬜ |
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
| [K-005](docs/tasks/kimi/K-005-sun-shader.md) | Production-шейдер Солнца | `BLOCKED` — ждёт выбора варианта |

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
| L1 · git | ветка `main`, история непрерывна | 2026-09-13 |
| L2 · теги и журнал | актуальные точки в CHECKPOINTS.md | 2026-09-13 |
| L3 · ZIP-архивы | подписанные архивы и SHA-256 в backups/BACKUP-LOG.md | 2026-09-13 |
| Восстановление | пройдено: история читается, сборка и 135 тестов проходят | 2026-09-13 |
| **Принятый риск** | всё на одном диске `D:`, remote не будет (Q1). Защищает от ошибок, не от отказа диска | — |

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
