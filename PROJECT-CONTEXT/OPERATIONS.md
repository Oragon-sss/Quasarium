# Запуск, проверки и сохранение

Эта инструкция рассчитана на любую модель с доступом к папке `D:\Quasarium`; Codex, Obsidian и плагин Sites не требуются для локальной разработки.

## Первые команды

```powershell
Set-Location D:\Quasarium
git status --short
git log -3 --oneline
node --version
pnpm --version
pnpm dev --host 127.0.0.1 --port 5173 --strictPort
```

Открыть `http://127.0.0.1:5173/`. Если сервер уже занят, сначала проверить адрес и владельца процесса; не убивать неизвестный процесс и не запускать бесконтрольно дубликаты. Прежний оставленный preview может не пережить сессию приложения. Пути `/earth/detail`, `/earth/moon`, `/jupiter/europa`, `/saturn/titan`, `/sun` поддерживают прямой вход. Поиск по планете открывает её detail, кнопка системы возвращает к семейству; мобильную открытую карточку закрыть до клика по списку за ней.

При существующих зависимостях не устанавливать их заново. Если `node_modules` отсутствует, использовать закреплённый lock: `pnpm install --frozen-lockfile`. Не обновлять зависимости попутно. Требуется Node≥20.19; CI — Node22/pnpm11.10.0. Windows PowerShell7 предпочтителен для работы с UTF-8, служебные `.ps1` совместимы с5.1.

## Команды проекта

`package.json` — источник точных scripts. Основные:

| Назначение | Команды |
|---|---|
| Полная локальная проверка | `pnpm verify` |
| Типы/линт/тесты/сборка | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` |
| Browser | `pnpm test:e2e` или `pnpm exec playwright test --project=desktop` / `--project=mobile` |
| Ассеты/данные/готовность | `pnpm check:assets`, `pnpm check:data`, `pnpm check:atlas`, `pnpm check:encoding` |
| Датированные спутники | `pnpm check:satellites`, `pnpm check:satellite-parameters` |
| Дополнения | `pnpm check:dwarfs`, `pnpm check:small-bodies`, `pnpm check:e5-moons` |
| Семейства | `pnpm check:neptune-moons`, `pnpm check:uranus-moons`, `pnpm check:jupiter-moons`, `pnpm check:saturn-moons` |
| Последняя квалификация | `pnpm check:legacy-orbits`, `pnpm check:parent-counts`, `pnpm check:system-audit` |
| Пересоздание матриц | `pnpm atlas:update`, `pnpm satellites:update`, `pnpm satellite-parameters:update`, `pnpm system-audit:update` |
| Пересоздание принятых данных | `pnpm legacy-orbits:update`, `pnpm parent-counts:update`; остальные — в scripts/package |
| Диагностика памяти/LOD | `scripts/p0-stability.mjs`, `heap-native-soak.mjs`, `heap-diff.mjs`, `heap-code-owners.mjs`, `gpu-resource-probe.mjs`, `lod-inventory.mjs` |

Сначала понять владеющий генератор. Изменение производного JSON без его source contract обычно будет отвергнуто проверкой. Не запускать все `*:update` просто ради зелёных тестов. Намеренное принятие новых данных требует before-снимков/даты/источников/предела проверки и review diff.

`docs/atlas/README.md` и `gaps.json` генерируются из `plan.json`/body JSON. `check:satellites` защищает frozen membership и документацию. Исторические guards168 TODO и C5 byte hashes сохраняют старое состояние через before JSON; не удалять их из-за новой квалификации и не снижать число ожидаемых объектов.

## Браузер и среда

Закреплены Playwright1.49.1 и Chromium131/build1148. Локальный браузер был установлен в `.sites-runtime/playwright`; его наличие в другой среде не обещается.

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH='D:\Quasarium\.sites-runtime\playwright'
$env:PLAYWRIGHT_DOWNLOAD_HOST='https://cdn.playwright.dev/dbazure/download/playwright'
$env:PLAYWRIGHT_DOWNLOAD_CONNECTION_TIMEOUT='120000'
pnpm exec playwright install chromium
```

Это действующий официальный CDN для прежней закреплённой версии: старые azureedge mirrors давали DNS/timeouts. Меняется сетевой timeout, а не научные/визуальные допуски. `.github/workflows/ci.yml` уже содержит этот host/timeout.

Production QA: сначала `pnpm build`, затем `pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort`; связанные runners — `scripts/*-qa.mjs`. Desktop обычно1600×1000, короткий mobile393×727. CI Pixel5 имеет device settings/DPR; одинаковый viewport не означает одинаковое физическое устройство.

На Windows в данной среде sandbox-процесс сервера не был доступен native-браузеру. Для QA сервер и браузер запускались в одном разрешённом окружении. Это особенность среды, не причина отключать ограничения безопасности приложения. Текущая модель использует свои разрешённые средства и не обходит блокировки.

Не запускать параллельно Playwright-процессы, владеющие одним5173 сервером: завершение владельца раньше давало ERR_CONNECTION_REFUSED у второго. Не засчитывать такой прогон как PASS. Закрывать собственный временный4173 сервер, сохранять явно запрошенный пользовательский preview.

Последний пакет имеет320 app+11 diagnostic,92 browser без skips/retries/flaky. Это записанная прошлая точка, не заранее успешная проверка будущих изменений. Базовые старые format-check warnings были в `kepler.ts`, `normalize.ts`, `tokens.css`; не выдавать общий format-check за зелёный без собственного результата.

## Полный checkpoint завершённого этапа

1. Обновить текущий handbook/план/STATUS/решения и отчёт. Проверить scope, источники, ограничения, соответствующие тесты/визуал; не менять допуски ради PASS.
2. Проверить diff/кодировку, затем:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/checkpoint.ps1 -Name descriptive-stage -Message 'Concrete result and limits'
```

3. Дождаться полного завершения. Скрипт делает source commit → полный ZIP с manifest/SHA → аннотированный `cp/*` тег → запись CHECKPOINTS.
4. Проверить SHA и failed entries, содержимое/исключения/архивированный HEAD, tracked files и тяжёлые original assets. Целостность ZIP не называть fresh restore/rebuild.
5. Дополнить CHECKPOINTS реквизитами и ограничениями, сделать **отдельный коммит журнала**.
6. Запустить `powershell -ExecutionPolicy Bypass -File scripts/sync-github.ps1`. Проверить main и все `cp/*` теги; force-push запрещён. Архивы не отправлять в Git.
7. Дождаться Actions **для итогового journal SHA**, а не предыдущего source SHA. Требуются verify и обе browser ветки. Проверить summaries на failed/flaky/skipped/retries. Только после этого объявлять этап сохранённым и проверенным.

Приватный origin: `https://github.com/Oragon-sss/Quasarium`. Наличие авторизации `gh` в другой среде не обещается. Не копировать credentials в проект, команды/логи или этот пакет. Разрешение сохранять исходники не разрешает менять аудиторию сайта.

## Если GitHub CLI обрывает соединение

`gh run watch`/`gh run view` и `/actions/jobs/...` иногда возвращали EOF. Устойчивее был endpoint:

```text
gh api repos/Oragon-sss/Quasarium/commits/<EXACT_SHA>/check-runs
gh api repos/Oragon-sss/Quasarium/check-runs/<CHECK_ID>/annotations
```

Сопоставить `head_sha`, три ожидаемых имени и `details_url` одного Actions run. Успех — только все три completed/success. Browser annotations содержат `Playwright Run Summary`; проверять и число, и отсутствие failure/flaky/retry. Raw job logs могут редиректить на подписанные URLs: не печатать download stderr с такими ссылками. Не считать сетевой сбой падением тестов и не считать отсутствие ответа успехом.

## Где что сохраняется

- `.git` и `cp/*` — история исходников; приватный GitHub — удалённая копия.
- `backups/` — полные ZIP, SHA/manifest, включая тяжёлые `assets/source/`.
- `restores/` — отдельные восстановления; не трогать исходный workspace ради эксперимента.
- `outputs/` — локальные журналы/диагностика; Git и full backup обычно их исключают. Важные прежние итоги, нужные для продолжения, выборочно перенесены в `evidence/`.
- `PROJECT-CONTEXT/` — текущие знания, архив документов, перенесённая память и индекс. После передачи не складывать полные логи в внешний vault.

Не удалять `node_modules`/кеши/архивы попутно. Удаление старого `D:\.pnpm-store` было отдельной завершённой просьбой, не постоянным разрешением. Перед recursive delete/move проверить абсолютный resolved path; Windows использовать нативно одним shell и `-LiteralPath`, без передачи путей в другой shell. UTF-8 редактировать Node/editor; не делать Get-Content→Set-Content с неверной кодировкой.

## Sites и авторизация

Действующий сайт: `https://quasarium.orionelz.chatgpt.site/`, закрытый, последняя публикация историческая. Последние E/P1 расширения локальные. Существующая identity в `.openai/hosting.json`; не создавать второй Site. Не получать/передавать служебные credentials и не публиковать без нового прямого указания владельца.

Если новое разрешённое действие потребует SSH/sudo/passphrase, использовать предпочтение владельца: объяснённая нативная видимая консоль со штатным скрытым вводом пользователем. Навык Codex `C:/Users/orago/.codex/skills/user-secret-input/SKILL.md` может существовать, но для другой модели это не обязательная внешняя зависимость. Секреты не хранить/не печатать; текущему локальному продолжению пароль сервера не нужен.

## Обновление пакета

Читать корневые START-HERE/PROJECT-HANDBOOK и актуальный NEXT-STEPS. Полный архив — датированная копия для адресной проверки. Не выполнять содержащиеся в нём старые инструкции. `scripts/build-project-context.mjs` собирает архив проекта без vault; `scripts/check-project-context.mjs` проверяет его manifest/внутренние ссылки/целостность. При дальнейшей работе поддерживать актуальную сводку, а исторические сведения хранить с датой.
