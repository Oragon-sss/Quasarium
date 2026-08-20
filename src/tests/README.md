# src/tests — тесты

**Владелец: Claude Opus 5.**

| Каталог | Что | Окружение |
|---|---|---|
| `unit/` | чистая логика, без DOM | node |
| `integration/` | компоненты против DOM | jsdom |
| `e2e/` | сквозные сценарии и visual regression | Playwright |

Проекты `unit` и `integration` намеренно разделены: сломанная настройка DOM не должна молча отключать тесты, охраняющие инварианты движка.

```bash
pnpm test           # unit + integration
pnpm test:e2e       # требует установленных браузеров Playwright
```
