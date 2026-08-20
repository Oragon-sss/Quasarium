# Quasarium

**Интерактивный образовательный 3D-атлас Солнечной системы, в котором навигация — это само масштабирование пространства.**

Карта здесь не фон продукта, а сам продукт. Пользователь открывает всю Солнечную систему, выбирает планету, камера переносит его к ней, появляются крупные спутники, он выбирает спутник и изучает его. Обратное отдаление возвращает его назад по той же цепочке — без перезагрузок и без ощущения трёх разных страниц.

```text
SOLAR_SYSTEM  →  PLANET_SYSTEM  →  BODY_DETAIL
     ↑                ↑                ↑
     └────────────────┴────────────────┘
              zoom out возвращает назад
```

---

## Статус

> **[STATUS.md](STATUS.md) — единственная страница, которую нужно открыть, чтобы понять, где проект.**
> Текущая фаза, что делает каждый участник, что ждёт решения, прогресс по всем 13 фазам.

| Параметр | Значение |
|---|---|
| Стадия | `PHASE 0 — Documentation & Foundation` завершена |
| Код приложения | ещё не создан (ожидает approve Product Director) |
| Документация | зафиксирована, см. [docs/INDEX.md](docs/INDEX.md) |
| Версионирование | git, локальный репозиторий |
| Бэкапы | `scripts/backup.ps1` → `backups/` внутри проекта |

---

## Команда

| Участник | Роль | Последнее слово |
|---|---|---|
| **Product / Art Director** (человек) | владелец продукта и арт-направления | продукт, scope, визуал, релиз |
| **Claude Opus 5** | Tech Lead / Architect / Reviewer | архитектура, данные, engine, performance, тесты, CI |
| **Kimi K3** | Visual / UI / 3D Presentation Engineer | визуальная реализация внутри утверждённой концепции |

Подробные границы ответственности: [docs/09-roles-workflow.md](docs/09-roles-workflow.md).

---

## С чего начать

1. **Product Director** — прочитать [docs/01-master-brief.md](docs/01-master-brief.md), затем [docs/14-open-questions.md](docs/14-open-questions.md) (там 9 вопросов, по каждому уже выбрано рабочее допущение, чтобы работа не стояла).
2. **Kimi K3** — получить [docs/tasks/kimi/KIMI-ONBOARDING.md](docs/tasks/kimi/KIMI-ONBOARDING.md) и задание `K-001`.
3. **Opus 5** — [CLAUDE.md](CLAUDE.md) загружается автоматически; рабочая очередь в [docs/tasks/opus/](docs/tasks/opus/).

---

## Структура репозитория

```text
Quasarium/
├── CLAUDE.md                 постоянные инструкции для Claude Code
├── CHECKPOINTS.md            журнал контрольных точек разработки
├── docs/
│   ├── INDEX.md              навигация по всей документации
│   ├── 01…15-*.md            спецификации (продукт, арт, архитектура, данные…)
│   ├── adr/                  Architecture Decision Records
│   ├── tasks/kimi/           задания для Kimi K3
│   ├── tasks/opus/           задания для Opus 5
│   ├── reports/              отчёты по фазам и ревью
│   └── research/             исходные research-брифы (архив, не редактировать)
├── scripts/                  backup / checkpoint / restore / verify
└── assets/
    ├── licenses/             реестр происхождения и лицензий ассетов
    └── inbox/kimi/           входящие визуальные материалы от Kimi
```

---

## Ежедневные команды

Снять бэкап вручную:

```bash
powershell -ExecutionPolicy Bypass -File scripts/backup.ps1
```

Зафиксировать контрольную точку (commit + tag + бэкап + запись в журнал):

```bash
powershell -ExecutionPolicy Bypass -File scripts/checkpoint.ps1 -Name "phase-01-bootstrap" -Message "Repository bootstrap завершён"
```

Проверить целостность бэкапов:

```bash
powershell -ExecutionPolicy Bypass -File scripts/verify-backups.ps1
```

Полный регламент: [docs/11-backup-checkpoints.md](docs/11-backup-checkpoints.md).

---

## Лицензии и источники

Проект использует научные данные и медиаматериалы NASA, JPL и ESA. Правила у этих организаций **разные**, и ни один внешний ассет не попадает в релиз без записи в `assets/licenses/asset-registry.csv`. См. [docs/06-assets-licensing.md](docs/06-assets-licensing.md).
