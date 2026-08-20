# 10 · Git workflow

> Владелец: **Claude Opus 5**.

---

## 1. Ветки

```text
main                     защищённая, всегда собирается, всегда с зелёным CI
│
├── feat/opus-engine     движок, камера, масштабы
├── feat/opus-data       схема, ingestion, валидация
├── feat/kimi-sun        визуал Солнца
├── feat/kimi-solar-system
├── feat/kimi-ui
├── data/<обновление>    обновление научного набора
├── fix/<что-чинится>
└── docs/<что-меняется>
```

**Ветки короткоживущие.** Ветка живёт дни, а не недели: чем дольше она живёт, тем дороже слияние и тем выше риск потерять работу.

**Имя ветки содержит владельца** (`opus` / `kimi`) — это делает очевидным, чей review нужен.

---

## 2. Коммиты

Формат: `type(scope): краткое описание в повелительном наклонении`

```text
feat(core): add CoordinateMapper with AU to scene conversion
fix(assets): dispose KTX2 textures on body unmount
perf(lod): add hysteresis to screen-space thresholds
docs(art): fix Sun rejection criteria wording
data(bodies): update Jupiter satellite count as of 2026-08
test(engine): cover zoomOut idempotency
chore(ci): add asset-license-check job
```

Типы: `feat` · `fix` · `perf` · `refactor` · `docs` · `data` · `test` · `chore` · `visual`.

**Коммит атомарен:** одна логическая единица работы. Коммит с сообщением «фиксы» и 40 изменёнными файлами — это потеря возможности откатить что-то одно.

**Коммитить часто.** Незакоммиченная работа не защищена ничем.

---

## 3. Pull request

Каждый PR обязан содержать:

```text
## Что сделано
## Почему (ссылка на задание K-XXX / O-XXX или ADR)
## Изменённые области владения    ← если трогает чужой каталог, отметить явно
## Тесты
## Performance (если применимо)
## Screenshots (обязательно для visual-изменений, before/after)
## Риски и допущения
## Чек-лист
```

**Review ownership:**

| Что меняется | Кто ревьюит |
|---|---|
| `src/core/**`, `src/data/**`, `src/tests/**` | Opus |
| `src/visual/**`, `src/components/**`, `src/styles/**` | Opus (техника) + Product Director (визуал) |
| публичный API между слоями | Opus обязательно |
| документация арт-направления | Product Director |
| `scripts/**`, CI | Opus |

---

## 4. CI-последовательность

```text
typecheck
    ↓
lint
    ↓
unit
    ↓
integration
    ↓
build
    ↓
e2e
    ↓
visual regression
    ↓
asset-license-check
```

Порядок не случайный: быстрые и дешёвые проверки идут первыми, чтобы не тратить время на медленные при очевидной поломке.

**Merge в `main` возможен только при зелёном CI.** Это делается обязательным требованием защиты ветки, а не договорённостью.

---

## 5. Visual regression

Golden screenshots хранятся в репозитории и обновляются **осознанно**, отдельным коммитом с объяснением, а не автоматически при каждом падении.

Обязательный набор эталонов:

```text
Solar System              Earth selected            Earth System
Moon Detail               Jupiter System            Europa Detail
Saturn System             Search open
Mobile Solar System       Mobile Body Detail
```

Правило: **изменился эталон — это визуальное решение, которое видит Product Director.** Молча перезаписать golden screenshot нельзя.

---

## 6. Теги

```text
phase-01-bootstrap        завершение фазы
phase-02-data
...
cp/2026-08-19-1430        контрольная точка (создаётся scripts/checkpoint.ps1)
v0.1.0-mvp                релиз
```

Теги аннотированные (`git tag -a`), с сообщением, описывающим состояние проекта.

---

## 7. Запреты

```text
git push --force в main            никогда
переписывание истории              только в своей неопубликованной ветке
коммит секретов и .env             никогда
коммит node_modules / dist         никогда
merge с красным CI                 никогда
удаление ветки до merge            только после чекпоинта
```

**`git reset --hard`, `git clean -fd`, удаление веток и любые операции с потенциальной потерей работы выполняются только после чекпоинта** ([11-backup-checkpoints.md](11-backup-checkpoints.md)).

---

## 8. Удалённый репозиторий

На момент фиксации документа удалённого репозитория нет — проект живёт в локальном git плюс ZIP-бэкапы. Это **осознанное временное состояние**, а не норма: локальный диск является единой точкой отказа.

Подключение приватного удалённого репозитория — решение Product Director (см. [14-open-questions.md](14-open-questions.md), Q1). После подключения:

```bash
git remote add origin <url>
git push -u origin main --follow-tags
```

и `git push` становится третьим уровнем защиты работы наравне с ZIP-бэкапами.
