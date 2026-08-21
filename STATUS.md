# STATUS — где проект прямо сейчас

> **Это единственная страница, которую Product Director должен открывать, чтобы понять состояние проекта.**
> Обновляется Opus в конце каждой фазы и при каждой приёмке работы Kimi.
> Последнее обновление: **2026-08-21 14:30**

---

## Сейчас

| | |
|---|---|
| **Текущая фаза** | 4 — Engine · camera · scale · **завершена** ([отчёт](docs/reports/opus/phase-04-engine-2026-08-21.md)) |
| **Следующая фаза** | 2 — Visual discovery (**Kimi**). Без него дальше двигаться нельзя |
| **Что делает Opus** | работа без Kimi исчерпана · ждёт первой сдачи на ревью |
| **Что делает Kimi** | не подключён · K-001…K-004 готовы к выдаче |
| **Что нужно от Product Director** | **выдать Kimi онбординг и K-001** · положить изображения референса в `assets/inbox/reference/` |
| **Код приложения** | три масштаба работают end-to-end на реальных орбитах |
| **Последняя контрольная точка** | `cp/20260820-2316-phase-01-bootstrap` |
| **Бэкапы** | 6 архивов, целостность проверена, восстановление протестировано |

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
| `pnpm test:e2e` | ✅ 12 в Chromium (+4 пропущено: мобильная навигация — фаза 9) |
| `pnpm build` | ✅ 1.7 с, ~275 КБ gzip при бюджете 4 МБ |
| `pnpm check:assets` · `pnpm check:data` | ✅ и **доказано**, что падают на нарушениях |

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
| 2 | Visual discovery | Kimi | 🔵 **следующая** — ждёт подключения Kimi |
| 3 | Scientific data foundation | Opus | ✅ **DONE** · [отчёт](docs/reports/opus/phase-03-data-2026-08-21.md) |
| 4 | Engine · camera · scale | Opus | ✅ **DONE** · [отчёт](docs/reports/opus/phase-04-engine-2026-08-21.md) |
| 5 | AssetManager · LOD | Opus | ⬜ нужны настоящие ассеты |
| 6 | Solar System scene | Kimi | ⬜ |
| 7 | Planet System scenes | Kimi + Opus | ⬜ |
| 8 | Body Detail · Inspector | Kimi + Opus | ⬜ |
| 9 | Menu · search · mobile | Kimi | ⬜ |
| 10 | Visual polish | Kimi | ⬜ |
| 11 | Performance hardening | Opus | ⬜ |
| 12 | Tests · accessibility | Opus | ⬜ |
| 13 | Release candidate | Opus | ⬜ |

Подробные критерии приёмки каждой фазы — [docs/12-roadmap.md](docs/12-roadmap.md).

---

## Очередь заданий

### Kimi K3

| ID | Задание | Статус |
|---|---|---|
| [K-001](docs/tasks/kimi/K-001-visual-direction-tokens.md) | Visual direction + design tokens | `READY` |
| [K-002](docs/tasks/kimi/K-002-sun-concepts.md) | 10 вариантов Солнца | `READY` |
| [K-003](docs/tasks/kimi/K-003-menu-wallpapers.md) | 10 чистых wallpapers | `READY` |
| [K-004](docs/tasks/kimi/K-004-ui-compositions.md) | UI-композиции | `READY` |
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
| L1 · git | ветка `main`, история непрерывна | 2026-08-20 |
| L2 · теги и журнал | 7 контрольных точек | 2026-08-21 |
| L3 · ZIP-архивы | 7 архивов, SHA-256 сходятся | 2026-08-21 |
| Восстановление | пройдено: история читается, статус чист | 2026-08-20 |
| **Принятый риск** | всё на одном диске `D:`, remote не будет (Q1). Защищает от ошибок, не от отказа диска | — |

Следующая проверка восстановления: **перед стартом фазы 4** или до 2026-09-03.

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
