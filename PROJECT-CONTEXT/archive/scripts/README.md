# Скрипты

Автоматизация регламента из [../docs/11-backup-checkpoints.md](../docs/11-backup-checkpoints.md).

Все скрипты — PowerShell, совместимы с Windows PowerShell 5.1 и PowerShell 7. Сообщения на английском намеренно: файлы `.ps1` без BOM Windows PowerShell читает в системной кодировке, и кириллица в теле скрипта превращается в мусор.

---

## checkpoint.ps1 — главная команда

Коммит → аннотированный тег → проверенный ZIP-снимок → запись в `CHECKPOINTS.md`.

```bash
powershell -ExecutionPolicy Bypass -File scripts/checkpoint.ps1 -Name "phase-01-bootstrap" -Message "Фундамент репозитория готов"
```

| Параметр | Значение |
|---|---|
| `-Name` | обязательный. Короткое имя: `phase-01-bootstrap`, `pre-data-sync` |
| `-Message` | что зафиксировано. Попадает в тег и журнал |
| `-NoBackup` | пропустить ZIP (только если снимок сделан минуту назад) |
| `-NoCommit` | не коммитить, пометить текущий HEAD |
| `-Dest` | каталог хранилища, по умолчанию `backups/` внутри проекта |

**Когда запускать:** до любого рискованного действия и после любого завершённого.

---

## backup.ps1 — снимок без коммита

```bash
powershell -ExecutionPolicy Bypass -File scripts/backup.ps1
powershell -ExecutionPolicy Bypass -File scripts/backup.ps1 -Label "before-refactor"
powershell -ExecutionPolicy Bypass -File scripts/backup.ps1 -Mode light
```

| Параметр | Значение |
|---|---|
| `-Mode` | `full` (по умолчанию) или `light` — без `assets/source/**` |
| `-Label` | метка. **Помеченные архивы никогда не удаляются ротацией** |
| `-Keep` | сколько непомеченных архивов хранить, по умолчанию 30 |
| `-Dest` | каталог хранилища |
| `-Quiet` | без подробного вывода |

Что делает помимо архивации: собирает git-состояние, считает SHA-256, пишет манифест, проверяет архив сразу после создания и только потом удаляет старые.

**Не архивируются:** `node_modules`, `dist`, `build`, `coverage`, `.vite`, `.turbo`, `test-results`, `playwright-report`, а также `backups` и `restores` — они лежат внутри проекта, и без этого исключения архивы вкладывались бы друг в друга.
**Архивируются:** `.git` (история — самое ценное) и `assets/source/**` в режиме `full` (единственная защита тяжёлых исходников).

---

## verify-backups.ps1 — проверка целостности

```bash
powershell -ExecutionPolicy Bypass -File scripts/verify-backups.ps1
```

Открывает каждый архив, сверяет число файлов с манифестом, проверяет SHA-256, предупреждает, если свежий архив старше 24 часов.

Коды возврата: `0` — всё хорошо, `1` — есть повреждённые архивы, `2` — архивы целы, но свежего нет.

---

## restore.ps1 — восстановление

```bash
powershell -ExecutionPolicy Bypass -File scripts/restore.ps1 -List
powershell -ExecutionPolicy Bypass -File scripts/restore.ps1 -Backup latest
powershell -ExecutionPolicy Bypass -File scripts/restore.ps1 -Backup "phase-01"
```

**Никогда не распаковывает поверх рабочего каталога.** Всегда в новую папку `restores/restore-<timestamp>/`, дальше решает человек.

Перед распаковкой проверяет SHA-256 и отказывается восстанавливать из повреждённого архива.

---

## Прежде чем восстанавливать

```bash
git reflog
```

Почти всё, что было закоммичено, живо и достаётся этой командой за десять секунд. Восстановление из архива — следующий шаг, а не первый.

---

## Регламент проверки

Раз в две недели или перед крупной фазой:

```text
1. verify-backups.ps1              целостность всех архивов
2. restore.ps1 -Backup latest      распаковка в отдельную папку
3. git log -1 в распакованной копии — история читается?
4. установка зависимостей и сборка — проект рабочий?
5. запись результата в CHECKPOINTS.md
```

Непроверенный бэкап — это не бэкап.
