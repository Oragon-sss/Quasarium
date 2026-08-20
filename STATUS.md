# STATUS — где проект прямо сейчас

> **Это единственная страница, которую Product Director должен открывать, чтобы понять состояние проекта.**
> Обновляется Opus в конце каждой фазы и при каждой приёмке работы Kimi.
> Последнее обновление: **2026-08-20 21:00**

---

## Сейчас

| | |
|---|---|
| **Текущая фаза** | 0 — Documentation & Foundation · **завершена** |
| **Следующая фаза** | 1 — Repository bootstrap ([O-002](docs/tasks/opus/O-002-repository-bootstrap.md)) · ожидает старта |
| **Что делает Opus** | ждёт отмашки на O-002 |
| **Что делает Kimi** | не подключён · [K-001](docs/tasks/kimi/K-001-visual-direction-tokens.md) разблокировано, можно выдавать |
| **Что нужно от Product Director** | только решение о старте фазы 1 — блокирующих вопросов больше нет |
| **Код приложения** | ещё не существует |
| **Последняя контрольная точка** | `cp/20260820-2050-status-dashboard` |
| **Бэкапы** | 3 архива, целостность проверена, восстановление протестировано |

---

## Решения Product Director

| Дата | Вопрос | Решение | Следствие |
|---|---|---|---|
| 2026-08-20 | Q1 · удалённый репозиторий | **не подключаем** | ZIP-архивы — единственная защита вне репозитория; дисциплина чекпоинтов стала обязательной |
| 2026-08-20 | Q3 · визуальный референс | **не существует** | `03-art-direction.md` — первоисточник; от discovery нужен широкий разброс вариантов |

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
| 1 | Repository bootstrap | Opus | ⬜ READY — ждёт старта |
| 2 | Visual discovery | Kimi | ⬜ READY — можно вести параллельно с фазой 1 |
| 3 | Scientific data foundation | Opus | ⬜ ожидает фазу 1 |
| 4 | Engine · camera · scale | Opus | ⬜ ожидает фазы 1 и 3 |
| 5 | AssetManager · LOD | Opus | ⬜ |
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
| [O-002](docs/tasks/opus/O-002-repository-bootstrap.md) | Bootstrap репозитория | `READY` |
| [O-003](docs/tasks/opus/O-003-data-foundation.md) | Схема и научные данные | `READY` |
| [O-004](docs/tasks/opus/O-004-engine-scale-camera.md) | Движок: масштабы и камера | `BLOCKED` |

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
| L1 · git | 5 коммитов, ветка `main` | 2026-08-20 |
| L2 · теги и журнал | 3 контрольные точки | 2026-08-20 |
| L3 · ZIP-архивы | 3 архива, SHA-256 сходится | 2026-08-20 |
| Восстановление | пройдено: история читается, статус чист | 2026-08-20 |
| **Принятый риск** | всё на одном диске `D:`, remote не будет (Q1). Защищает от ошибок, не от отказа диска | — |

Следующая проверка восстановления: **перед стартом фазы 1** или до 2026-09-03.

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
