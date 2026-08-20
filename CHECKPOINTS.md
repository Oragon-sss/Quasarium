# CHECKPOINTS

Журнал контрольных точек проекта. Каждая запись — состояние, к которому можно вернуться.

Пополняется автоматически скриптом `scripts/checkpoint.ps1`; ручные пояснения приветствуются.
Регламент: [docs/11-backup-checkpoints.md](docs/11-backup-checkpoints.md).

```bash
powershell -ExecutionPolicy Bypass -File scripts/checkpoint.ps1 -Name "<имя>" -Message "<что зафиксировано>"
```

**Вернуться к состоянию:**

```bash
git checkout cp/<timestamp>-<имя>
```

---
