# src/styles — токены и глобальные стили

**Владелец: Codex; визуальная приёмка — Product Director.**

Единственный источник значений — `tokens.json`. Команда `node scripts/design-tokens.mjs` из корня обновляет CSS приложения, копии в `assets/inbox/kimi/tokens/` и отчёт по контрасту. Сгенерированные файлы вручную не редактировать.

Направление и ограничения описаны в [visual-direction.md](../../docs/visual-direction.md). Новые базовые цвета не добавляются. Для воспроизводимой визуальной проверки запустить приложение и `node scripts/visual-foundation-qa.mjs` (требуется установленный Microsoft Edge).
