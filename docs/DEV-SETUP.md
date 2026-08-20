# Настройка окружения разработки

---

## Требования

| Инструмент | Версия | Проверка |
|---|---|---|
| Node.js | ≥ 20.19 | `node --version` |
| pnpm | ≥ 10 | `pnpm --version` |
| Git | любая современная | `git --version` |

Проверено на Node 24.18 и pnpm 11.10 под Windows 11.

---

## Запуск с нуля

```bash
pnpm install
```

```bash
pnpm dev
```

Откроется `http://localhost:5173` — оболочка с трёхпанельной раскладкой и работающим Canvas.

---

## Команды

| Команда | Что делает |
|---|---|
| `pnpm dev` | dev-сервер с горячей перезагрузкой |
| `pnpm build` | typecheck + production-сборка |
| `pnpm preview` | просмотр собранной версии |
| `pnpm typecheck` | только проверка типов |
| `pnpm lint` | ESLint, ноль предупреждений допустимо |
| `pnpm test` | unit + integration |
| `pnpm test:unit` | только чистая логика |
| `pnpm test:integration` | только компоненты против DOM |
| `pnpm test:e2e` | Playwright, требует установленных браузеров |
| `pnpm check:assets` | реестр лицензий ассетов |
| `pnpm check:data` | провенанс научных данных |
| `pnpm verify` | всё подряд, как в CI |

Браузеры для e2e ставятся один раз:

```bash
pnpm exec playwright install chromium
```

---

## Что стоит знать заранее

### pnpm блокирует install-скрипты

pnpm 10+ по умолчанию не запускает postinstall-скрипты зависимостей и **прерывает любую команду**, пока их не разрешат явно. Для esbuild это критично — без его бинарника не стартуют ни Vite, ни Vitest.

Разрешение лежит в `pnpm-workspace.yaml`:

```yaml
allowBuilds:
  esbuild: true
```

Это не обходной путь, а осознанное разрешение конкретного пакета. Новую зависимость с install-скриптом придётся добавлять сюда так же явно — и это правильно: скрипт установки выполняется с вашими правами.

### `exactOptionalPropertyTypes` включён

`tsconfig.json` строгий, включая `exactOptionalPropertyTypes` и `noUncheckedIndexedAccess`. Практическое следствие: нельзя передать `undefined` туда, где свойство просто необязательное. Вместо

```ts
{ workers: isCI ? 1 : undefined }
```

пишется

```ts
{ ...(isCI ? { workers: 1 } : {}) }
```

Это ловит целый класс ошибок на границах слоёв и стоит небольшого неудобства.

### jsdom не умеет canvas

В integration-тестах `HTMLCanvasElement.prototype.getContext` подменён так, чтобы честно возвращать `null`. Это не заглушка ради тишины: именно этот путь проверяет работу 2D-fallback, который является частью продукта.

---

## Алиасы импортов

```text
@core/*        src/core/*
@data/*        src/data/*
@visual/*      src/visual/*
@components/*  src/components/*
@app/*         src/app/*
@styles/*      src/styles/*
@tests/*       src/tests/*
```

Алиасы объявлены трижды — в `tsconfig.json`, `vite.config.ts` и `vitest.config.ts`. При добавлении нового нужно обновить все три, иначе разойдутся сборка и тесты.

---

## Границы владения проверяются машиной

Линт запрещает:

- импорт `@visual/*` и `@components/*` внутри `src/core/**`;
- импорт `three` и слоёв представления внутри `src/data/**`;
- `setState` внутри `useFrame`;
- создание материалов и геометрии в цикле рендера.

Это не стилистические предпочтения, а инварианты проекта из [04-architecture.md](04-architecture.md) и [07-performance.md](07-performance.md). Два агента работают параллельно, и граница, записанная только словами, рано или поздно пересекается.

---

## Если что-то сломалось

```bash
pnpm install --force
```

```bash
git status
```

Перед любым рискованным действием — контрольная точка:

```bash
powershell -ExecutionPolicy Bypass -File scripts/checkpoint.ps1 -Name "before-<что>" -Message "<зачем>"
```

См. [11-backup-checkpoints.md](11-backup-checkpoints.md).
