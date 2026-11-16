# Документация Quasarium — навигация

> Для передачи другой модели2026-11-16: [единый вход](../START-HERE.md), [руководство](../PROJECT-HANDBOOK.md), [полный пакет знаний](../PROJECT-CONTEXT/README.md). Старые документы ниже сохранены как рабочие источники/история.

---

Актуальный блок: [P1-02B-2 ·датированные счётчики](reports/codex/p1-02b-counts/report.md). Далее физические параметры/dispositions и общий P2–P9.

## Читать в первую очередь

| Кто | Что |
|---|---|
| **Хочу просто понять, где проект** | [../STATUS.md](../STATUS.md) — одна страница, всё состояние |
| **Product / Art Director** | [01-master-brief.md](01-master-brief.md) → [14-open-questions.md](14-open-questions.md) → [12-roadmap.md](12-roadmap.md) |
| **Kimi K3** | [tasks/kimi/KIMI-ONBOARDING.md](tasks/kimi/KIMI-ONBOARDING.md) → [03-art-direction.md](03-art-direction.md) → своё задание |
| **Claude Opus 5** | [../CLAUDE.md](../CLAUDE.md) → [04-architecture.md](04-architecture.md) → [tasks/opus/](tasks/opus/) |

---

## Спецификации

| # | Документ | Владелец | О чём |
|---:|---|---|---|
| 01 | [Master Brief](01-master-brief.md) | Product Director | конституция проекта, красные линии |
| 02 | [Продукт и scope](02-product-scope.md) | Product Director | сценарии, состояния, критерии приёмки |
| 03 | [Арт-направление](03-art-direction.md) | Product Director / Kimi | палитра, Солнце, UI-композиция |
| 04 | [Архитектура](04-architecture.md) | Opus | слои, структура, Engine Facade, границы |
| 05 | [Модель данных](05-data-model.md) | Opus | схема, источники, ingestion, валидация |
| 06 | [Ассеты и лицензии](06-assets-licensing.md) | Opus / Kimi | форматы, пайплайн, права NASA/ESA |
| 07 | [Производительность](07-performance.md) | Opus | бюджеты, LOD, деградация |
| 08 | [Доступность](08-accessibility.md) | Opus / Kimi | WCAG 2.2 AA, клавиатура, fallback |
| 09 | [Роли и workflow](09-roles-workflow.md) | все | ownership, конфликты, ритм |
| 10 | [Git workflow](10-git-workflow.md) | Opus | ветки, коммиты, PR, CI |
| 11 | [Бэкапы и чекпоинты](11-backup-checkpoints.md) | Opus | три уровня защиты работы |
| 12 | [Дорожная карта](12-roadmap.md) | Opus | фазы, gates, риски |
| 13 | [Протокол ревью](13-review-protocol.md) | Opus | как проверяется работа Kimi |
| 14 | [Открытые вопросы](14-open-questions.md) | Product Director | что не решено и что делается пока |
| 15 | [Глоссарий](15-glossary.md) | все | единые термины |
| 16 | [Визуальный референс](16-visual-reference.md) | Product Director / Kimi | разбор 8 эталонных изображений |

---

## Рабочие материалы

| Раздел | Содержимое |
|---|---|
| [E3 · отчёт](reports/codex/e3-dwarf-systems/report.md) | пять карликовых систем локально, источники и явные неизвестные орбиты; следующий E4 |
| [E2 · отчёт](reports/codex/e2-structures/report.md), [снимки](reports/codex/e2-structures/review.html) | главный пояс и кольца Юпитера/Нептуна локально; ограничения, проверки и открытая приёмка |
| [atlas/README.md](atlas/README.md) | актуальная матрица каждого тела, источники, пакеты и полный аудит пропусков P1 |
| [atlas/scope-2026-10-28.md](atlas/scope-2026-10-28.md) | актуальный расширенный состав, полный каталог спутников, очередь реализации E0–E5 и будущие F1–F4 |
| [atlas/satellites/README.md](atlas/satellites/README.md) | датированный полный реестр465 подтверждённых спутников выбранных систем, источники и состояния каждой записи |
| [adr/](adr/) | Architecture Decision Records — почему приняты ключевые решения |
| [tasks/kimi/](tasks/kimi/) | задания для Kimi K3 |
| [tasks/opus/](tasks/opus/) | задания для Opus 5 |
| [reports/templates/](reports/templates/) | шаблоны отчётов и вердиктов |
| [reports/kimi/](reports/kimi/) | сданные отчёты Kimi |
| [reports/opus/](reports/opus/) | отчёты по фазам и вердикты ревью |
| [DEV-SETUP.md](DEV-SETUP.md) | как поднять проект с нуля, команды, подводные камни |
| [DECISION-LOG.md](DECISION-LOG.md) | журнал мелких решений, не тянущих на ADR |
| [research/](research/) | **архив** исходных research-брифов — не редактировать |

---

## Правило приоритета документов

При противоречии побеждает документ, стоящий выше в списке:

```text
1. 01-master-brief.md            конституция
2. решение Product Director      зафиксированное в DECISION-LOG.md
3. ADR                           архитектурные решения
4. спецификации 02–15
5. задания tasks/
6. research/                     исторический контекст, НЕ источник истины
```

Файлы в `research/` — это исходные брифы, из которых собрана документация. Они сохранены для истории и содержат ссылки на несуществующие файлы и устаревшие формулировки. **Ссылаться на них как на источник истины нельзя.**

- E5-A · четыре спутника: [отчёт](reports/codex/e5a-four-moons/report.md); E5 целиком открыт.

- E5-B · [полный каталог спутников в интерфейсе](reports/codex/e5b-satellite-catalogue/report.md).
