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

## cp/20260820-2018-phase-00-documentation

| | |
|---|---|
| Date | 2026-08-20 20:18 |
| Branch | main |
| Commit | 5269bc9 |
| Committed now | yes |
| Archive | quasarium_full_20260820-201837_phase-00-documentation.zip |

Documentation foundation, ownership rules, Kimi task specs and backup automation are in place.

### Проверка восстановления — 2026-08-20

| Шаг | Результат |
|---|---|
| `verify-backups.ps1` | 1 архив, целостность и SHA-256 в порядке |
| `restore.ps1 -Backup latest` | распаковано 168 файлов в отдельный каталог |
| `git log` в восстановленной копии | история читается, все 3 коммита на месте |
| `git status` в восстановленной копии | чисто |

Регламент восстановления пройден. Следующая проверка — перед фазой 1 или через две недели.

**Замечание:** тег чекпоинта создаётся **после** архива, поэтому внутри самого архива его нет — есть коммит, на который он указывает. Это осознанный порядок: тег, обещающий чекпоинт без архива, хуже отсутствия тега. Тег попадает в следующий по времени архив.

Тестовый каталог восстановления удалён вместе с переносом хранилища внутрь проекта (2026-08-20).

## cp/20260820-2020-phase-00-complete

| | |
|---|---|
| Date | 2026-08-20 20:20 |
| Branch | main |
| Commit | a2c5fc1 |
| Committed now | yes |
| Archive | quasarium_full_20260820-202010_phase-00-complete.zip |

Phase 0 complete: docs verified, all internal links resolve, backup and restore chain tested end to end.

## cp/20260820-2050-status-dashboard

| | |
|---|---|
| Date | 2026-08-20 20:50 |
| Branch | main |
| Commit | 373d361 |
| Committed now | yes |
| Archive | quasarium_full_20260820-205041_status-dashboard.zip |

Added STATUS.md as the single tracking page; wired it into README, INDEX, CLAUDE.md and the checkpoint reminder.

## cp/20260820-2124-decisions-q1-q3

| | |
|---|---|
| Date | 2026-08-20 21:24 |
| Branch | main |
| Commit | 3a55f24 |
| Committed now | yes |
| Archive | quasarium_full_20260820-212403_decisions-q1-q3.zip |

Product Director decisions recorded: no remote repository (Q1), no external visual reference (Q3). Docs, ADR-0006, Kimi tasks and STATUS.md updated accordingly.

## cp/20260820-2234-storage-inside-project

| | |
|---|---|
| Date | 2026-08-20 22:34 |
| Branch | main |
| Commit | cc15ca2 |
| Committed now | yes |
| Archive | quasarium_full_20260820-223401_storage-inside-project.zip |

All Quasarium storage moved inside the project folder: backups/ and restores/, both excluded from git and from archives. No directories are created outside D:\Quasarium anymore.

## cp/20260820-2252-before-reference-and-bootstrap

| | |
|---|---|
| Date | 2026-08-20 22:52 |
| Branch | main |
| Commit | efcf69a |
| Committed now | yes |
| Archive | quasarium_full_20260820-225202_before-reference-and-bootstrap.zip |

Snapshot before recording the visual reference and starting the application bootstrap.

## cp/20260820-2316-phase-01-bootstrap

| | |
|---|---|
| Date | 2026-08-20 23:16 |
| Branch | main |
| Commit | 3d43630 |
| Committed now | yes |
| Archive | quasarium_full_20260820-231615_phase-01-bootstrap.zip |

Phase 1 complete: working application skeleton, all checks green, visual reference recorded as docs/16.

## cp/20260821-1359-phase-03-data

| | |
|---|---|
| Date | 2026-08-21 14:00 |
| Branch | main |
| Commit | 4d6a76d |
| Committed now | yes |
| Archive | quasarium_full_20260821-140007_phase-03-data.zip |

Phase 3 complete: 26-body catalogue sourced from JPL SSD and NASA Science, Kepler solver, full validator, 54 tests green.

## cp/20260821-1427-phase-04-engine

| | |
|---|---|
| Date | 2026-08-21 14:27 |
| Branch | main |
| Commit | eea2269 |
| Committed now | yes |
| Archive | quasarium_full_20260821-142712_phase-04-engine.zip |

Phase 4 complete: three scale levels work end to end in a real browser on JPL orbits. 147 tests. Four defects found by tests, all fixed.

## cp/20260821-1552-fix-status-encoding

| | |
|---|---|
| Date | 2026-08-21 15:52 |
| Branch | main |
| Commit | 769a37e |
| Committed now | yes |
| Archive | quasarium_full_20260821-155237_fix-status-encoding.zip |

Restore STATUS.md from git after a PowerShell round-trip mangled it; add check:encoding guard to verify and CI.

## cp/20260913-2126-codex-takeover-baseline

| | |
|---|---|
| Date | 2026-09-13 21:26 |
| Branch | main |
| Commit | dfe6727 |
| Committed now | no, tagged existing HEAD |
| Archive | quasarium_full_20260913-212609_codex-takeover-baseline.zip |

Clean baseline before Codex continues Quasarium

### Проверка восстановления — 2026-09-13

| Шаг | Результат |
|---|---|
| `verify-backups.ps1` | 11 архивов проверены, SHA-256 и состав сходятся |
| `restore.ps1 -Backup latest` | последний архив восстановлен в отдельную папку |
| `git log` / `git status` | история читается, восстановленная копия чистая |
| установка зависимостей | успешно, все пакеты получены из локального кеша |
| production-сборка | успешно |
| тесты | 135 из 135 прошли |

Рабочая папка не перезаписывалась. Следующая регламентная проверка — перед фазой 6 или до 2026-09-27.

## cp/20260913-2128-codex-takeover-stage-0

| | |
|---|---|
| Date | 2026-09-13 21:28 |
| Branch | main |
| Commit | b1b1f98 |
| Committed now | yes |
| Archive | quasarium_full_20260913-212821_codex-takeover-stage-0.zip |

Codex takeover completed: restore drill passed and project status refreshed

## cp/20260913-2132-before-visual-foundation

| | |
|---|---|
| Date | 2026-09-13 21:32 |
| Branch | main |
| Commit | b946979 |
| Committed now | no, tagged existing HEAD |
| Archive | quasarium_full_20260913-213224_before-visual-foundation.zip |

Preserve stage 0 before design token and framing work

## cp/20260913-2145-visual-foundation-stage-1

| | |
|---|---|
| Date | 2026-09-13 21:45 |
| Branch | main |
| Commit | 6ed1ff7 |
| Committed now | yes |
| Archive | quasarium_full_20260913-214520_visual-foundation-stage-1.zip |

Design tokens, contrast validation and measured scene framing complete; awaiting owner visual review

## cp/20260915-1841-before-stage-2-concepts

| | |
|---|---|
| Date | 2026-09-15 18:41 |
| Branch | main |
| Commit | d4d9429 |
| Committed now | no, tagged existing HEAD |
| Archive | quasarium_full_20260915-184119_before-stage-2-concepts.zip |

Preserve visual foundation before Sun, environment and UI concept exploration

## cp/20260915-1853-stage-02-concept-selection

| | |
|---|---|
| Date | 2026-09-15 18:53 |
| Branch | main |
| Commit | 9509268 |
| Committed now | yes |
| Archive | quasarium_full_20260915-185352_stage-02-concept-selection.zip |

Ten Sun directions, ten environment compositions and five UI layouts prepared for Product Director selection

## cp/20261004-1757-before-stage-3-scene

| | |
|---|---|
| Date | 2026-10-04 17:58 |
| Branch | main |
| Commit | c69dc26 |
| Committed now | no, tagged existing HEAD |
| Archive | quasarium_full_20261004-175754_before-stage-3-scene.zip |

Preserve concept selection before approved A+C+J Sun and 01+08+10 environment implementation

## cp/20261004-1841-stage-3-scene

| | |
|---|---|
| Date | 2026-10-04 18:41 |
| Branch | main |
| Commit | 21d53ce |
| Committed now | yes |
| Archive | quasarium_full_20261004-184125_stage-3-scene.zip |

Approved Sun A+C+J and environment 01+08+10; 136 tests; 20 navigation cycles clean; private Sites published; GitHub stage synchronization required

## cp/20261005-1735-before-stage-4

| | |
|---|---|
| Date | 2026-10-05 17:36 |
| Branch | main |
| Commit | 3e34bfd |
| Committed now | no, tagged existing HEAD |
| Archive | quasarium_full_20261005-173554_before-stage-4.zip |

Before stage 4: sourced maps and mobile navigation

## cp/20261005-1758-stage-4-maps-mobile

| | |
|---|---|
| Date | 2026-10-05 17:58 |
| Branch | main |
| Commit | 3cb45cd |
| Committed now | yes |
| Archive | quasarium_full_20261005-175847_stage-4-maps-mobile.zip |

Stage 4 first iteration: three sourced maps, managed textures, mobile navigation; private Sites published; 143 tests and clean 20-cycle QA

## cp/20261005-2222-before-planet-detail

| | |
|---|---|
| Date | 2026-10-05 22:22 |
| Branch | main |
| Commit | 5adfb09 |
| Committed now | no, tagged existing HEAD |
| Archive | quasarium_full_20261005-222233_before-planet-detail.zip |

Before planet detail routes and high-quality map view

## cp/20261005-2232-stage-4-planet-detail

| | |
|---|---|
| Date | 2026-10-05 22:32 |
| Branch | main |
| Commit | 4d083bd |
| Committed now | yes |
| Archive | quasarium_full_20261005-223244_stage-4-planet-detail.zip |

Planet detail, deep links, map rotation and explicit teaching light; 146 tests; clean 20-cycle resource QA; private Sites published

## cp/20261007-1356-stage-4-catalog-search

| | |
|---|---|
| Date | 2026-10-07 13:56 |
| Branch | main |
| Commit | bea651d |
| Committed now | yes |
| Archive | quasarium_full_20261007-135625_stage-4-catalog-search.zip |
| SHA-256 | E2CEEE3F2D903FF669C882C25DE94B28D1B8EABD71F46FCBA76AB6FA40C74CDF |

Catalogue search published privately; 151 tests and desktop/narrow browser QA pass. GitHub Actions verification remains open due API TLS timeouts.

## cp/20261007-1404-stage-4-search-verified

| | |
|---|---|
| Date | 2026-10-07 14:05 |
| Branch | main |
| Commit | cb2a1f6 |
| Committed now | yes |
| Archive | quasarium_full_20261007-140449_stage-4-search-verified.zip |
| SHA-256 | E174B8B72CC7BB8ED35888BB4B1202E064C6D9F883AC37D4F98447FCC6C5984D |

Catalogue search complete: private Sites published; 151 tests and 25 e2e passed on GitHub. Final documentation and verified full archive saved.

## cp/20261007-1429-stage-4-moon-map

| | |
|---|---|
| Date | 2026-10-07 14:29 |
| Branch | main |
| Commit | 60566d3 |
| Committed now | yes |
| Archive | quasarium_full_20261007-142940_stage-4-moon-map.zip |
| SHA-256 | F178A38AB825AF7998D7790B5A017531E9A64960D1656C5874CA485D25E7F59D |

LRO-based Moon visualization published privately; source limitations and hashes retained; mip seam fixed; 155 tests and 20-cycle browser QA pass. Exact final GitHub CI is the handoff gate.

## cp/20261007-1512-stage-4-satellite-maps

| | |
|---|---|
| Date | 2026-10-07 15:12 |
| Branch | main |
| Commit | c7240fc |
| Committed now | yes |
| Archive | quasarium_full_20261007-151240_stage-4-satellite-maps.zip |

Europa Voyager-Galileo and Titan Cassini ISS infrared maps published; 160 tests and full local e2e passed; provenance and gaps retained

SHA-256 ZIP: `E5A7D401170C82BBB80899A0129F42D84668AFE830F5FFD1B5AD38E62E2EAABF`. Оригиналы Европы/Титана и четыре прежних оригинала включены; финальная сверка GitHub/CI выполняется после отдельного коммита журнала.

## cp/20261007-1723-stage-4-rings-light

| | |
|---|---|
| Date | 2026-10-07 17:23 |
| Branch | main |
| Commit | 41fdbbf |
| Committed now | yes |
| Archive | quasarium_full_20261007-172310_stage-4-rings-light.zip |

Separate artistic Saturn/Uranus rings with geometric shadows and filtered bands; 166 tests, 35 local e2e, 40 navigation cycles; private Sites updated

SHA-256 ZIP: `A52AB08DB412FC66B75C3AE986F194E5B961A1AD123FA54F36719560BA1B0F5F`. Полный архив: история, отчёт света/колец, все шесть оригиналов карт; 720 файлов. Прежний этап спутников дополнительно принят успешным CI точного SHA и сверкой 26 тегов. Итоговые GitHub/CI этой итерации проверяются после отдельного коммита журнала.

## cp/20261008-0908-stage-5-performance-baseline

| | |
|---|---|
| Date | 2026-10-08 09:08 |
| Branch | main |
| Commit | fe27906 |
| Committed now | yes |
| Archive | quasarium_full_20261008-090808_stage-5-performance-baseline.zip |

Production baseline; orbit GPU buffer ownership fixed; JS heap trend remains open; private Sites deployed and local checks passed.

SHA-256 ZIP: `0B2C0E0B1AC9C761F3F35203E80C47E34D50C81DB79724935F9723343364507D`. Полный архив: история, before/after JSON, 18 снимков, отчёт и все шесть оригиналов карт; 806 файлов. Повторно проверены хеш и обязательные записи. Итоговые main/28 тегов и CI проверяются после отдельного коммита журнала; общая приёмка JS heap остаётся открытой.

## cp/20261008-0942-stage-5-heap-analysis

| | |
|---|---|
| Date | 2026-10-08 09:42 |
| Branch | main |
| Commit | 3393bc8 |
| Committed now | yes |
| Archive | quasarium_full_20261008-094227_stage-5-heap-analysis.zip |

Stage 5 iteration 2: 720 Earth-Moon cycles, early and late heap comparisons; V8 code and browser diagnostics dominate growth, memory release gate remains open; application bundle unchanged.

SHA-256 ZIP: `44A98524A59AB527033C5E94481E0807442448CB47A7012A57420169AE84191D`. Полный архив: история, отчёт, три прогона, два агрегированных сравнения, инструменты и все шесть оригиналов карт; 843 файла. Хеш и обязательные записи проверены; raw heaps/.sites-runtime исключены. App bundle неизменен, Sites остаётся owner-private без повторного deploy. Итоговые main/29 тегов и CI проверяются после отдельного коммита журнала; общая приёмка heap не закрыта.

## cp/20261008-1417-stage-5-native-heap-user-testing

| | |
|---|---|
| Date | 2026-10-08 14:18 |
| Branch | main |
| Commit | d6bd2e2 |
| Committed now | yes |
| Archive | quasarium_full_20261008-141751_stage-5-native-heap-user-testing.zip |

Stage 5 iteration 3: 900 minimal-CDP cycles, late heap fluctuation with remaining drift; user testing gate and feedback register added; application and private Site unchanged.

SHA-256 ZIP: `F486F24AB333A69427BEF4750709BC274B9A186ABE77159E813EF965B095CF7B`. Полный архив: история, инструкция и реестр ручной проверки, отчёт/оба прогона/агрегаты, инструменты и все шесть оригиналов карт; 862 файла. Хеш и обязательные записи повторно проверены; raw heaps/.sites-runtime исключены. 168 тестов приложения + 2 диагностических, verify прошёл. Общая память и пользовательская приёмка остаются открытыми; Sites/bundle неизменны. Итоговые main/30 тегов и Actions проверяются после отдельного коммита журнала.

## cp/20261008-1510-stage-5-continuous-lod

| | |
|---|---|
| Date | 2026-10-08 15:10 |
| Branch | main |
| Commit | 3ef5dd0 |
| Committed now | yes |
| Archive | quasarium_full_20261008-151030_stage-5-continuous-lod.zip |

Stage 5 iteration 4: continuous surface leases, regression controls, resize footer fix, owner-private Sites v9; 178 application tests, 2 diagnostics, 37 e2e and one existing skip. KTX2, full memory, physical mobile and user acceptance remain open.

SHA-256 ZIP: `9D36624D48737065197818B09EBBE8AF407D1C85143191FBBB165B6AD17DE1FD`. 916 файлов, полный архив с историей, новым загрузчиком/тестами, production JSON и снимками, документацией и всеми шестью научными оригиналами. Хеш и обязательный состав повторно проверены; raw heaps/.sites-runtime исключены. Полное восстановление и rebuild нового ZIP не заявляются. Sites v9/source `6533347`, native succeeded, owner-private. Итоговые main/31 cp/* тегов и Actions проверяются после отдельного коммита этого журнала; финальный результат CI сохраняется во втором мозге.

## cp/20261009-1051-stage-5-ktx-pilot

| | |
|---|---|
| Date | 2026-10-09 10:51 |
| Branch | main |
| Commit | e5eef70 |
| Committed now | yes |
| Archive | quasarium_full_20261009-105138_stage-5-ktx-pilot.zip |

Stage 5 iteration 5: six KTX2 codec probes, 27 browser-lab loads, measured BC7 mip payload and quality/transfer tradeoffs; published v9 unchanged. Owner feedback Markdown added; user acceptance and physical mobile remain open.

SHA-256 ZIP: `079541F26E7B113CEC5E8B430BC884ECC560B1E97AE2CB8D5BF1B4F4B5596A40`. 416 файлов, полный архив: Git history (packed objects), скрипт/standalone lab/JSON/девять QA crops, рабочий MD владельца с имеющимся вложением и все шесть научных оригиналов. Хеш/обязательный состав повторно проверены; кандидаты, инструменты и raw heaps из .sites-runtime исключены. 178 тестов приложения + 2 diagnostics, verify прошёл; JS/CSS хеши совпадают с Sites v9, повторного deploy нет. Финальные main/32 cp/* тегов и Actions проверяются после отдельного коммита журнала. KTX2 не внедрён, user/physical-mobile/memory gates открыты; полного restore/rebuild нового ZIP не заявлено.

## cp/20261009-1132-user-fixes-01-camera

| | |
|---|---|
| Date | 2026-10-09 11:32 |
| Branch | main |
| Commit | cd4308c |
| Committed now | yes |
| Archive | quasarium_full_20261009-113207_user-fixes-01-camera.zip |

User-approved camera UX: spherical drag, wheel scale transitions, gesture guards, production QA, 189 app tests and 49 e2e pass with one declared skip; owner-private Sites 10 succeeded; owner feedback preserved.

SHA-256 ZIP: `578211E69A737BC5DD190E12AA21E7332E8F72C61A36F8D23C44F53B1694F36E`. Полный архив 488 файлов / 210042105 bytes: Git history, камера/тесты/отчёт/production PNG/JSON, неизменённый заполненный MD/скриншот владельца, все шесть научных оригиналов. Хеш и обязательный состав проверены повторно, runtime/raw heaps исключены. Промежуточная точка перед дополнительным прямым запросом владельца убрать ползунок карты; финальный checkpoint и GitHub CI всего блока следуют после этого изменения. Sites 10 succeeded, source 2c83778. Physical mobile/user acceptance/memory открыты, полный restore/rebuild не заявляется.

## cp/20261009-1139-user-fixes-01-camera-no-slider

| | |
|---|---|
| Date | 2026-10-09 11:40 |
| Branch | main |
| Commit | 72a7abf |
| Committed now | yes |
| Archive | quasarium_full_20261009-113946_user-fixes-01-camera-no-slider.zip |

Final owner camera UX: drag/wheel/reset, legacy map slider removed by direct request, scientific UV unchanged; verify 190 app + 2 diagnostic, final local 49 e2e / one declared skip; owner-private Sites 11 succeeded.

SHA-256 ZIP: `402B1805C7C8204E022898C4E78EBBE8245CA65CBC9DDFDA59AF5C8A40A67EDF`. 532 файла / 212282817 bytes. Git history, final camera/тесты/отчёт/production PNG/JSON без slider, MD владельца и снимок, все шесть научных оригиналов включены; runtime исключён. Хеш/состав проверяются перед отдельным коммитом этого журнала. Sites 11 native succeeded, source 048981b. 190 app tests + 2 diagnostic, финальный локальный e2e 49 pass / 1 прежний skip. main/34 cp/* тегов и Actions точного итогового SHA сверяются после журнала. Physical mobile/user acceptance/memory открыты; полный restore/rebuild нового ZIP не заявляется.

## cp/20261009-1156-user-fixes-01-camera-ci

| | |
|---|---|
| Date | 2026-10-09 11:56 |
| Branch | main |
| Commit | f4497d9 |
| Committed now | yes |
| Archive | quasarium_full_20261009-115609_user-fixes-01-camera-ci.zip |

Camera block: optimize CI wheel layout queries and allow software-rendered scenarios to finish; assertions retained

## cp/20261009-1219-user-fixes-01-camera-stable-target

| | |
|---|---|
| Date | 2026-10-09 12:19 |
| Branch | main |
| Commit | 9700c8d |
| Committed now | yes |
| Archive | quasarium_full_20261009-121937_user-fixes-01-camera-stable-target.zip |

Camera block: retain wheel target on slow input, wait for camera readiness in e2e; Sites 12 and full local regression verified

## cp/20261009-1521-continuous-01-sun-earth-moon

| | |
|---|---|
| Date | 2026-10-09 15:21 |
| Branch | main |
| Commit | 061ccdf |
| Committed now | yes |
| Archive | quasarium_full_20261009-152108_continuous-01-sun-earth-moon.zip |

Continuous Sun Earth Moon prototype verified and published privately as Sites 13

## cp/20261009-1556-continuous-02-labels

| | |
|---|---|
| Date | 2026-10-09 15:56 |
| Branch | main |
| Commit | c4fa20a |
| Committed now | yes |
| Archive | quasarium_full_20261009-155636_continuous-02-labels.zip |

Screen-space labels verified without world rescaling; privately published as Sites 14

## cp/20261015-1600-continuous-03-navigation

| | |
|---|---|
| Date | 2026-10-15 16:01 |
| Branch | main |
| Commit | 84dc8e7 |
| Committed now | yes |
| Archive | quasarium_full_20261015-160056_continuous-03-navigation.zip |

Unified body selection and nested Moon navigation verified; privately published as Sites 15

## cp/20261015-1619-continuous-03-layout-stable

| | |
|---|---|
| Date | 2026-10-15 16:19 |
| Branch | main |
| Commit | 4cd2718 |
| Committed now | yes |
| Archive | quasarium_full_20261015-161931_continuous-03-layout-stable.zip |

One-shot measured framing prevents mobile hover wheel jump; Sites 16 verified locally

## cp/20261016-0822-style-01-illustrated

| | |
|---|---|
| Date | 2026-10-16 08:22 |
| Branch | main |
| Commit | 21c85e5 |
| Committed now | yes |
| Archive | quasarium_full_20261016-082217_style-01-illustrated.zip |

Reversible illustrated Earth Moon pilot from owner references; privately published as Sites 17

## cp/20261016-1634-continuous-04-realistic-memory

| | |
|---|---|
| Date | 2026-10-16 16:34 |
| Branch | main |
| Commit | e429d61 |
| Committed now | yes |
| Archive | quasarium_full_20261016-163408_continuous-04-realistic-memory.zip |

Realistic sourced Earth/Moon restored; Sites 18; 224 app + 2 diagnostic and 28 e2e passed; production GPU baseline and 300 native CDP cycles, memory gate remains open.

SHA-256 повторно проверен: `10B57D100C32B19EEE328B7590937507FDD7AA15A797F76DAB8C1C22C64D15BB`. 661 файл, 242,35 MB. Проверены Git HEAD, актуальный отчёт, все шесть научных оригиналов и перенесённая техническая история Obsidian; raw heaps/runtime отсутствуют. Полный restore/rebuild и независимый носитель не заявлены. Sites 18 source `b70fdc781424e37494150e9a8774d0a44afd0757`; приложение после упаковки не менялось. Подробные ограничения памяти — в отчёте continuous-04, не закрыты автоматически.

## cp/20261016-1706-visual-02-earth-sun

| | |
|---|---|
| Date | 2026-10-16 17:06 |
| Branch | main |
| Commit | 69d3ab0 |
| Committed now | yes |
| Archive | quasarium_full_20261016-170617_visual-02-earth-sun.zip |

Ocean display correction and NASA STEREO/SDO 304A solar map with 3D corona/prominence effects; private Sites 19; 228 app + 2 diagnostic, 34 e2e, 20 stable GPU cycles; memory acceptance remains open.

SHA-256 повторно проверен: `2BCD252706A01B6434A51E2D090535198683A71C9516B65E8276C0DE8207FC42`. 753 файла / 255,93 MB; Git HEAD, новый отчёт и все семь научных/наблюдательных оригиналов (включая NASA Sun) присутствуют. Runtime/raw heaps исключены, полный restore/rebuild и независимый носитель не заявляются. Sites 19 source `901d5ad1c44fcabbc152d19784fdcd866ec57a77`; после упаковки приложение не менялось. Карточка явно различает УФ-мозаику и учебные эффекты, память/physical mobile/визуальная приёмка остаются открыты.

## cp/20261016-1745-visual-03-earth-depth

| | |
|---|---|
| Date | 2026-10-16 17:45 |
| Branch | main |
| Commit | 0155021 |
| Committed now | yes |
| Archive | quasarium_full_20261016-174522_visual-03-earth-depth.zip |

Earth-first water reflection, separate NASA clouds and light-aware atmosphere; private Sites 20; 229 app + 2 diagnostic, 36 e2e passed, 20 stable GPU cycles; visual acceptance remains open.

SHA-256 повторно проверен: `607B71020276F72E529A8A032D0FD8C730D520ED10CC9D96DBB6D3F380E66725`. 841 файл / 269,56 MB. Git HEAD, актуальный отчёт и все восемь наблюдательных/научных оригиналов (включая новые облака) присутствуют; runtime/raw heaps исключены. Полный restore/rebuild и независимый носитель не заявляются. Sites 20 source `700be896d053c8627d540bfed74fae78a0b42857`, native succeeded; владелец один, внешних посетителей 0. После упаковки приложения менялись только отчёты/журнал. Визуальная приёмка Земли, отдельная переделка Солнца, общая память и физический телефон остаются открыты.

## cp/20261020-0946-visual-04-water-poles

| | |
|---|---|
| Date | 2026-10-20 09:46 |
| Branch | main |
| Commit | bb678b2 |
| Committed now | yes |
| Archive | quasarium_full_20261020-094605_visual-04-water-poles.zip |

Geographic water mask and disclosed polar cloud reconstruction; private Sites 21; 232 app + 2 diagnostic, 36 clean local e2e, stable 20 GPU cycles; owner repeat acceptance remains open.

SHA-256 повторно проверен: `81AA4B51CCF30C95CA94EF6CD4EA07E78986ED48ECEC92BA985D878C1AFCC07B`. 953 файла / 293,95 MB. Архив содержит Git HEAD/main, текущий отчёт, восемь оригиналов поверхностей/облаков и два ZIP Natural Earth land/lakes; runtime/raw heaps исключены. Полный restore/rebuild и независимый носитель не заявлены. Sites21 source `5dbc1f667931cde604dfd7c40511c5b771237e92`, private deployment succeeded; один владелец, 0 внешних посетителей. После упаковки приложения менялись только отчёт и журнал. Отзыв о новых исправлениях, длительная память и физический телефон остаются открыты; Солнце и движение облаков в этот блок не включались.

## cp/20261020-1127-visual-05-sun-photosphere

| | |
|---|---|
| Date | 2026-10-20 11:27 |
| Branch | main |
| Commit | 07e78c0 |
| Committed now | yes |
| Archive | quasarium_full_20261020-112739_visual-05-sun-photosphere.zip |

Sites22: disclosed sharp procedural photosphere, feathered corona, off-limb continuous prominence strands; 233 app + 2 diagnostic, 38 e2e passed. Production QA and warm GPU resources checked; manual/phone/long-memory gates remain open.

SHA-256 независимо повторно проверен: `194012474AB3A33895F0454155A3FAFA47B1AF78074705D06BA64156A5EFF6AE`. 1036 файлов / 307,06 MB; архив содержит main `07e78c03ecf627033c5d3e903ce25d214a176506`, новый shader/отчёт, восемь оригиналов поверхностей/облаков и два ZIP Natural Earth, без .sites-runtime. Полный restore/rebuild и независимый носитель не заявлены. Sites22 source `e3ce30e8d990dc77d0c09508db5cea973a282d97`, native private succeeded; один владелец / 0 внешних посетителей. После упаковки приложение не менялось, только отчёт и журнал. Визуальная приёмка Земли/Солнца, физический телефон и длительная память открыты.

## cp/20261020-1218-continuous-05-placeholders

| | |
|---|---|
| Date | 2026-10-20 12:19 |
| Branch | main |
| Commit | 07faea2 |
| Committed now | yes |
| Archive | quasarium_full_20261020-121845_continuous-05-placeholders.zip |

Sites23: persistent catalogue of Sun, eight planets and seventeen featured moons; new bodies are disclosed lightweight placeholders. 235 app + 2 diagnostic, 40 e2e passed, 30 production PNG, stable warmed GPU resources. Manual/phone/long-memory gates remain open.

SHA-256 независимо перепроверен: `03C2EE078910A0DC7E6FAE57C8675060127DF93676FC1FC4385CDE6325B19ACC`. 1159 файлов / 324,02 MB. Архив содержит main `07faea2c0e151840a4dbee84f90ab30d4cbdabc7`, новый placeholder shader, отчёт и актуальный план. Все 10 тяжёлых оригиналов поверхностей/облаков/Natural Earth совпали побайтно с диском; runtime/raw heaps исключены. Полный restore/rebuild и независимый носитель не заявлены. Sites23 source `2acf269005bc93fcd7260c74a1b3d1727a1d5de9`, native private succeeded, owner/1 account/0 external viewers. После упаковки приложение не менялось, только документация/журнал. Набор спутников неполный; болванки не закрывают UX материалов, физический телефон, длительную память и ручную приёмку.

## cp/20261020-1241-roadmap-01-full-system

| | |
|---|---|
| Date | 2026-10-20 12:41 |
| Branch | main |
| Commit | 7a6b4f5 |
| Committed now | yes |
| Archive | quasarium_full_20261020-124116_roadmap-01-full-system.zip |

Replan the complete agreed planetary atlas through materials, effects, device qualification, owner acceptance and RC; runtime unchanged.

SHA-256 независимо перепроверен: `98F294E0099CC0F471EF3CDF72B73677B99283CB890394FC485190BB2568F9E4`. ZIP: 677 файлов / 322,70 MB; присутствуют новый план, отчёт и `.git/HEAD` → main `7a6b4f50447c45dba7227b6334d77fc1d8d39104`. Runtime/node_modules/raw heap snapshots не включены; исторический JSON `minimal-300-no-snapshots.json` — обычный отчёт и сохранён. Полный restore/rebuild не выполнялся. Изменены только документы; Sites23 и его аудитория прежние. Для исходного runtime main `a76a450` Actions 39400014122 success, 40 e2e passed / 13,4 min; новый итоговый SHA документации требует отдельного CI, не приписывается прежнему run. Материалы всех тел, дополнительные спутники/малые тела, физический телефон и приёмка владельца остаются открытыми.

## cp/20261021-2125-p0-01-context-stability

| | |
|---|---|
| Date | 2026-10-21 21:26 |
| Branch | main |
| Commit | d55837f |
| Committed now | yes |
| Archive | quasarium_full_20261021-212530_p0-01-context-stability.zip |

Sites24: context-loss fallback and same-world recovery, 237 app plus 2 diagnostic and 46 e2e; 5400 long-run navigation samples retained, strict GPU memory gate remains open.

SHA-256 независимо перепроверен: `54251880F2CCEF9F619D7E47E7D91431CF8A435D284BFB7B48C185CB1AC6D880`. Full ZIP: 770 файлов / 334,73 MB; `.git/refs/heads/main` содержит `d55837feb7bcf75d33dc4438c20c9e18f02eb5bb`, новый monitor/диагностический сценарий/длинные JSON/отчёт присутствуют. Все 10 тяжёлых оригиналов assets/source совпали побайтно SHA-256 с диском. В архиве 0 outputs/runtime/raw heap snapshots. Полный restore/rebuild и независимый носитель не заявлены. Sites24 source `604b244031347a847d1b26de2cac360551c30d8e`, native private succeeded, аудитория прежняя; четыре JS/CSS из tar совпали с final dist. После упаковки только документы/журнал. Первый GPU strict failure сохранён, P0-02/физический телефон/приёмка открыты. Итоговый GitHub SHA после отдельного коммита журнала требует собственного CI, не подменяется прежним success.

## cp/20261024-0836-p0-02-lod-bound

| | |
|---|---|
| Date | 2026-10-24 08:36 |
| Branch | main |
| Commit | 9a21a03 |
| Committed now | yes |
| Archive | quasarium_full_20261024-083622_p0-02-lod-bound.zip |

Prove fixed 25-body LOD ownership and repeat 2700 transitions without Network or UtilityScript; runtime unchanged, late code/native memory gate remains open.

SHA-256 независимо перепроверен: `39AEEF4E01DDC7685A995395845CFA74DF35801E1A47E9023E0D9F7CDF88774F`. Full ZIP: 801 файл / 334,86 MB; `.git/refs/heads/main` содержит `9a21a034ba63fa4858ce0e094714626d37f38c68`. Новый анализатор/тесты, компактные результаты чистого CDP и отчёт присутствуют. Все 10 тяжёлых оригиналов assets/source совпали SHA-256 с диском; runtime/outputs/raw heaps/node_modules отсутствуют. Полное восстановление/rebuild из этого ZIP не заявляется. Verify 237 app + 5 diagnostic PASS; четыре production JS/CSS совпадают с Sites24. Публикация не менялась, доступ прежний. P0 целиком не закрыт: следующий шаг — поздний code/native retained-growth. После ZIP меняются только документы/журнал; отдельный итоговый SHA требует собственного GitHub CI, не подменяется прежним run.

## cp/20261024-0925-p0-03-late-memory

| | |
|---|---|
| Date | 2026-10-24 09:25 |
| Branch | main |
| Commit | 5fe9ffd |
| Committed now | yes |
| Archive | quasarium_full_20261024-092511_p0-03-late-memory.zip |

Qualify the current desktop scaffold: 5400 transitions, stable late live objects and GPU wrappers, existing-function code ownership and clean document exit; next P1, runtime unchanged.

SHA-256 независимо перепроверен: `F0D6AA732F96E7B71ED4BECD21ECB321E9F1E68FD7A44FD1F065EC499D5D3B56`. Full ZIP:825 файлов /335,02 MB; `.git/refs/heads/main`=`5fe9ffda395257834c0612bfe0827ef63a651351`. Анализатор/тесты code ownership, результаты позднего прогона/exit/окружения и отчёт присутствуют. Все10 тяжёлых originals assets/source совпали SHA-256; runtime/outputs/raw heaps/node_modules отсутствуют. Полный restore/rebuild из ZIP не заявлен. Verify237 app +11 diagnostic PASS; production JS/CSS прежнего Sites24 неизменны. P0 принят для текущего desktop-каркаса, далееP1; P7/телефон и владелец не приняты автоматически. После ZIP только документы/журнал; итоговый отдельный SHA требует своего успешного GitHub CI.

## cp/20261024-1244-p1-01-readiness

| | |
|---|---|
| Date | 2026-10-24 12:45 |
| Branch | main |
| Commit | 53d08af |
| Committed now | yes |
| Archive | quasarium_full_20261024-124439_p1-01-readiness.zip |

P1-01: per-body readiness/source registry, audit of 168 TODOs and 104 additional empty fields; no runtime changes; satellite selection pending owner.

SHA-256 независимо перепроверен: `01D22782B12783ED0E72460654BBBCF76D13F000BDA9A1A42E4C20B8C861FBF2`. Full ZIP:870 файлов /335,18 MB; `.git/refs/heads/main`=`53d08af298e8b3ca7627a99173b9efe20e26f782`. Все10 originals assets/source совпали побайтовым SHA-256; runtime/outputs/raw heaps/node_modules отсутствуют, failedEntries=0. Матрица26 тел, аудит168 TODO /307 пустых полей-блоков, 104 дополнительных, план/источники/тесты включены. Verify244 app +11 diagnostic PASS, 37 локальных ссылок проверены; encoding309 файлов PASS. Четыре production JS/CSS совпали с Sites24, научные JSON и ассеты прежние. Во втором мозге проверены краткое состояние/ссылки и дневной итог без технических логов. Состав21 спутник не утверждён, P1-02 впереди; безопасный доступ для будущей публикации Sites открыт. Полный restore/rebuild из ZIP не заявлен. После ZIP только журнал; отдельный итоговый коммит требует успешного GitHub CI своего SHA перед сдачей.

## cp/20261024-1436-p1-scope-approved

| | |
|---|---|
| Date | 2026-10-24 14:36 |
| Branch | main |
| Commit | 6e64b8a |
| Committed now | yes |
| Archive | quasarium_full_20261024-143620_p1-scope-approved.zip |

Owner approved release scope: Sun, 8 planets and 21 selected moons. Four additions planned, not implemented; data and runtime unchanged; P1 scientific review remains open.

SHA-256 независимо проверен: `3825053959F5FA1B0D1DDF62525D01430EF5C58769E2066BE697EDF17DCA6FFB`. Full ZIP:896 файлов /335,29 MB; manifest failedEntries=0, 659 tracked files (кроме дополненного после ZIP журнала) совпали SHA-256; runtime/outputs/raw heaps/dependencies исключены. Архив содержит коммит `6e64b8a0fba3350b08cb411ad2d90ac5e55446ea`. Локальный verify245 app +11 diagnostic PASS; encoding310 файлов PASS; четыре production JS/CSS прежние. Решение владельца и краткая память проверены; научные записи/карты/сцена четырёх новых спутников ещё не реализованы. P1 не закрыт, далее P1-02. Итоговый отдельный SHA журнала синхронизируется с GitHub; его новый CI остаётся отдельной проверкой, прежний run40083263406 не засчитывается этому SHA. Это фиксация решения о составе, не сдача завершённого P1.

## cp/20261025-1600-p1-02a-moon-data

| | |
|---|---|
| Date | 2026-10-25 16:01 |
| Branch | main |
| Commit | 03120d3 |
| Committed now | yes |
| Archive | quasarium_full_20261025-160049_p1-02a-moon-data.zip |

Prepare four approved moons outside the active scene: reviewed JPL/CODATA source rows, reproducible provenance and complete epoch/frame orbital sets, explicit gaps and CI guards; runtime unchanged, P1 remains open.

SHA-256 независимо перепроверен: `1EFE498800987FF0BC082AC2B1E05A3BC0BE7CA41C7AE453B7392386A6DD993B`. Full ZIP:947 файлов /335,44 MB; archived HEAD=`03120d3d57442ea7b029ae3a7cb2f1ac2022af9b`, failedEntries=0. Все670 tracked files (кроме дополненного после ZIP журнала) и10 originals assets/source совпали SHA-256; runtime/outputs/raw heaps/dependencies исключены. Включены source-выписка, четыре нормализованных JSON и аудит, генератор/проверка/тесты и отчёт. Полное восстановление/rebuild из ZIP не заявляется. Verify252 app +11 diagnostic PASS; encoding321 файлов PASS;49 локальных ссылок проверены. Активные26 тел/296 provenance/168 TODO и29 лицензированных файлов прежние; четыре JS/CSS совпали с Sites24. Новые48 sourced fields и32 TODO /44 null — только заготовки, не активная сцена. Краткая память проверена. После ZIP только журнал; отдельный конечный SHA синхронизируется и требует успешного CI до сдачи P1-02A. P1 целиком открыт, далее P1-02B и отдельная проверенная интеграция/безопасный доступ Sites.

## cp/20261025-1609-p1-02a-local-only

| | |
|---|---|
| Date | 2026-10-25 16:10 |
| Branch | main |
| Commit | 0195953 |
| Committed now | yes |
| Archive | quasarium_full_20261025-160954_p1-02a-local-only.zip |

Record owner instruction to continue local preparation only: no Sites publication or credential transfer. Prepared moon records and runtime remain unchanged; preserve private GitHub checkpoints.

SHA-256 независимо проверен: `7F74C249DB8C8C122651C829BF125924447C56A0C990245C354B426C01BBF542`. Full ZIP:966 файлов /335,52 MB; failedEntries=0, 670 tracked files (кроме нового дополнения журнала) и10 originals совпали SHA-256; runtime/outputs/raw heaps/dependencies исключены. Архив включает уточнённые AGENTS/STATUS/решения/отчёт и весь подготовленный P1-02A; archived HEAD=`01959536c883b19bf6bf809d8b5eb2d5b9825abe`. Правило владельца: пока только локальная подготовка без Sites/передачи credentials; закрытый GitHub/checkpoints сохраняются. Внешний вид/данные активного приложения прежние. После ZIP только журнал; предыдущий CI P1-02A относится к предыдущему SHA, новый конечный коммит требует отдельного successful CI перед сдачей. Полный restore/rebuild из ZIP не заявлен.

## cp/20261028-0042-e0-expanded-scope

| | |
|---|---|
| Date | 2026-10-28 00:43 |
| Branch | main |
| Commit | 4c57c1a |
| Committed now | yes |
| Archive | quasarium_full_20261028-004255_e0-expanded-scope.zip |

E0: approve expanded Solar System scope and full confirmed moon catalogue; retain local-only workflow

SHA-256 независимо проверен: `7152DE608DF034AB6DAED097B01E212310A87F8AB19A3D5CC634D29B2DD2FFD3`. Full ZIP:997 файлов /335,67 MB; failedEntries=0. Все672 tracked files (кроме дополненного после ZIP журнала) и10 originals assets/source совпали SHA-256; archived HEAD=`4c57c1a66e32be7e892edfa70d19a56839b48f1f`. Исключены runtime/outputs/raw heaps/dependencies; полный restore/rebuild не заявлен. Verify254 app +11 diagnostic PASS, encoding323 файлов PASS;5 локальных ссылок новых документов проверены. Новый состав/полный охват спутников/будущая очередь сохранены в проверяемом плане и краткой памяти; активные26 тел/четыре заготовки/296 provenance/168 TODO/29 ассетов прежние. Четыре JS/CSS совпали с Sites24; публикации/credentials не было. После архива только журнал; следующий отдельный итоговый SHA синхронизируется и требует собственного успешного CI до сдачи, прежний CI не засчитывается. E0 завершает решение/план, не реализацию новых тел; следующий E1 — снимок каталога/схема, затем E2–E5 и общие P2–P9.

## cp/20261028-0116-e1-satellite-catalogue

| | |
|---|---|
| Date | 2026-10-28 01:16 |
| Branch | main |
| Commit | 7d98b6e |
| Committed now | yes |
| Archive | quasarium_full_20261028-011605_e1-satellite-catalogue.zip |

E1: import dated full confirmed satellite identities with exact source snapshots, stable IDs and small-body schema; local only

SHA-256 независимо проверен: `B20CF823915041C0C28202B17F18982FA860FBA8BB5052AB171E1DFFB2414F06`. Full ZIP:1073 файлов /336,37 MB; failedEntries=0. Все690 tracked files (кроме дополненного после ZIP журнала) и10 originals assets/source совпали SHA-256; archived HEAD=`7d98b6ee4e9cec35cf9c7631bbb92376a6af80d1`. Исключены runtime/outputs/raw heaps/dependencies; полный restore/rebuild не заявлен. Verify266 app (193unit+73integration) +11 diagnostic PASS, encoding340 файлов PASS,29 локальных ссылок проверены.465 подтверждённых идентичностей/13родителей/293 без официального имени;21 прежний ID связан,5 Плутона сверены в двух источниках. Восемь raw-файлов совпали с Git-индексом без фильтров и сохранены с SHA/датой; генератор/схемы/12 адресных тестов и CI guard включены. Научная схема small_body/groups отделена от dwarf_planet; активные26 тел/17 спутников/296 provenance/168 TODO/29 ассетов прежние, четыре production JS/CSS совпали с Sites24. Краткая память проверена; публикации/credentials не было. После ZIP только журнал; отдельный итоговый SHA синхронизируется и требует собственного successful CI до сдачи. E1 — каталог/основа схемы, не465 моделей/числовых наборов; P1-02B и общие gates открыты, далее E2 пояс/кольца.

## cp/20261028-0239-e2-structures

| | |
|---|---|
| Date | 2026-10-28 02:40 |
| Branch | main |
| Commit | d8f01a9 |
| Committed now | yes |
| Archive | quasarium_full_20261028-024002_e2-structures.zip |

Local main asteroid belt and Jupiter/Neptune rings; sourced radii, educational profiles, shared framing/shadows and layer toggles. Verify 270 app +11 diagnostic, 56 e2e; production 22 captures and matched-state GPU plateau. Owner/device acceptance and final optics remain open. No Sites publication.

SHA-256 независимо проверен: `4A79230E4D018085CC6517597DA34DE46EEF7C48F1864CFCA97901A0FEFC0B52`. Full ZIP:803 entries, failedEntries=0;742 tracked files (кроме дополненного после ZIP журнала) и10 originals assets/source совпали SHA-256. Archived HEAD=`d8f01a9bbb7ee1a09a9eb85a6ef1fac292062a38`. Исключения runtime/outputs/heaps/dependencies проверены; полный restore/rebuild не заявлен. Verify270 app (197unit+73integration) +11 diagnostic,56 e2e /3,7min без retries/skips; staged encoding358 текстовых файлов PASS. Общий дополнительный format:check нашёл9 прежних неизменённых файлов; изменённые src проходят форматирование. Четыре raw HTML совпали с Git без фильтров; точные первичные страницы и неудачные журналы сохранены отдельно от кода. Production QA22 PNG просмотрены, их SHA/runner/четырёх JS-CSS проверены; Edge RTX3060Ti, короткие rAF67–102fps не равны draw-time или физическому телефону. Две Sun-baseline/post-FPS/hidden/shown371buffers/2470700bytes; warm0/10/20/return327/2102220,11programs/0shaders/8textures во всех точках. Нулевой рост при совпадающем конечном виде; три исходные ошибочные квалификации разных видов не переписаны в PASS. Краткая память проверена, активные26 тел/17 спутников и465 записей реестра прежние. Только локально, Sites24 не менялся/credentials не требовались. Полная ориентация/оптика P3/P5, устройства P7/личная приёмка P8 открыты. Далее E3 карликовые системы. После ZIP изменён только журнал; его отдельный итоговый SHA синхронизируется в GitHub и проходит собственный CI до сдачи.

## cp/20261028-0723-e3-dwarf-systems

| | |
|---|---|
| Date | 2026-10-28 07:24 |
| Branch | main |
| Commit | 92aef17 |
| Committed now | yes |
| Archive | quasarium_full_20261028-072349_e3-dwarf-systems.zip |

E3 local: five dwarfs and nine confirmed moons, 40 bodies, sourced epochs/pole adapter and four disclosed schematic moons. Verify 278 app +11 diagnostic; 60 e2e; 50 production captures and matched-state GPU plateau. Final surfaces, devices and owner acceptance remain open. No Sites publication.

SHA-256 независимо проверен: `93BDA53C3FC099E42C5AE0E2814D7C6D2B535482D314E89FC85E034A076809DB`. Full ZIP:1110 entries /375,33 MB, failedEntries=0; все850 tracked files (кроме дополненного после ZIP журнала) и10 originals assets/source совпали SHA-256. Archived HEAD=`92aef17439f9358e5769366e8ef13698416248d8`. Исключены runtime/outputs/heaps/dependencies/backups; полный restore/rebuild не заявлен.59 cp/* тегов сохранены. Verify278 app (205unit+73integration) +11 diagnostic PASS;60 локальных e2e /53,2s без flaky/skips/retries.400 staged текстовых файлов/118 локальных ссылок PASS;15 raw-source SHA и байты Git-индекса совпали, прежние26 JSON тел не изменены. Научные оценки/эпохи/плоскости и ограничения — в отчёте E3; неизвестные4 орбиты не выдуманы.

Production QA50 PNG просмотрены, SHA runner/4 JS-CSS/всех PNG проверены. Оба terminal-baseline и warm0/10/20/return:509 buffers /3042508bytes; оба Sun-baseline/post-FPS/hidden/shown:529 /3276844, всегда11 programs /0 shaders /8 textures.800 заключительных переходов без роста при совпадающем прогретом виде; не driver VRAM/поздний heap или квалификация физических телефонов. Ранние неуспешные/прерванные прогоны и причины сохранены, пороги равенства не ослаблены. Условные модели37 из40, научная доводка P1-02B, карты/эффекты P3–P5, устройства P7/личная приёмка P8 открыты. Краткая память обновлена и прочитана обратно. Далее E4 другие группы малых тел; E5 остальные спутники. Sites24/закрытый доступ прежние, credentials не нужны. После ZIP изменён только журнал; отдельный итоговый SHA синхронизируется в GitHub и требует собственного successful CI до сдачи.

## cp/20261029-1925-e4-small-bodies

| | |
|---|---|
| Date | 2026-10-29 19:26 |
| Branch | main |
| Commit | f138af4 |
| Committed now | yes |
| Archive | quasarium_full_20261029-192542_e4-small-bodies.zip |

E4 local: seven small bodies, three sourced bounded orbital subsets (379 points), 47 persistent models. Verify284 app +11 diagnostic; full64 e2e and final14 native Chromium checks;32 production captures, exact bounded GPU stability. Mobile layer overlay fixed; scientific/model/device/owner gates open. No Sites publication.

SHA-256 независимо проверен: `564C9ED421F6D2C664C142705E4F86BB8B1524823A6E39CF16BDFD367D0D86FC`. Full ZIP:1347 entries /392,18 MB, failedEntries=0;936 tracked files (кроме дополненного после ZIP журнала) и10 originals assets/source совпали SHA-256. Archived HEAD=`f138af49285524211698bc3ea2d3ee3a79a89f9b`. Исключения runtime/outputs/heaps/dependencies/backups проверены; полный restore/rebuild не заявлен.60 cp/* тегов сохранены.20 первичных источников совпали SHA и с Git-индексом без фильтров; прежние40 JSON не изменены.47 моделей /551 provenance /316 TODO; старые104 необъявленных пробела остаются открыты.

Verify284 app (211unit+73integration) +11 diagnostic PASS. Полный последовательный Edge/CDP64 e2e /4,8min без flaky/skips/retries; после последнего исправления панели14 адресных native Chromium-сценариев /1min.441 staged текстовый файл encoding PASS.32 production PNG просмотрены в контактных листах, ключевые карточки/панель полноразмерно; единственный изменившийся после CSS mobile-layers повторно просмотрен, остальные31 совпали SHA. Хеши runner/probe/4 JS-CSS/32 PNG независимо проверены. Три прогрева/baseline/cycle10/20/layers-restored:315buffers/1262384bytes; отдельное normal-motion окно20s фиксированного обзора:283/997840; всегда12programs/0shaders/8textures. Это ограниченный E4 маршрут/переключатели, не поздний heap/VRAM или физические устройства. Исходные launch/watch/parallel-CDP неуспехи и снимок перекрытия панели сохранены; численные утверждения/существующие тестовые таймауты не ослаблены. CI job20→30min по наблюдённому предыдущему бюджету16,5min/60 сценариев и расширению47/64, не изменение порогов тестов.

Реальные JPL-подвыборки по128 исходных строк,379 точек после исключения семи отдельных моделей; на узкой сцене до64 на группу. Это не полный каталог/плотность/положения на сегодня; эфемеридная точность/погрешности не заявлены. Синодические периоды не выданы за сидерические, старые размеры/неизвестные поля раскрыты. Кольца Харикло пока только в данных/карточке.44 модели условны; P1-02B/финальные формы/карты/эффекты/устройства/приёмка открыты. Краткая память проекта/дневная запись обновлены и прочитаны обратно. Далее E5 спутники по семействам. Sites24/закрытый доступ не менялись, credentials не использовались. После ZIP меняется только журнал; его отдельный итоговый SHA синхронизируется в закрытый GitHub и должен пройти собственный successful CI до сдачи.

## cp/20261112-1429-e5a-four-moons

| | |
|---|---|
| Date | 2026-11-12 14:30 |
| Branch | main |
| Commit | b0f2bc4 |
| Committed now | yes |
| Archive | quasarium_full_20261112-142943_e5a-four-moons.zip |

E5-A: four sourced moons,51 persistent models;287 app+11 diagnostic tests,66 browser scenarios,28 production captures; verified epoch/frame and Uranus orbit direction. E5 remains open, Sites local only.

Источник: b0f2bc4decd2cbe59892da8cb6416e7ecc6b1ad0. ZIP SHA-256:211CEDD51D89D29D4C24711A07BC70DF8D7EDF1797E6217FD1023C822C0668CA;1532 entries,407.30MB,0 failed entries. Независимо проверены988 отслеживаемых файлов и10 исходных материалов; archived main совпал, исключения runtime/deps/heaps/backups PASS. Это проверка целостности, не restore/rebuild.

Verify214unit+73integration+11diagnostic PASS,66 native Chromium e2e /7.7min без retries/flaky/skips.456 staged text encoding PASS.28 production PNG просмотрены; SHA кадров/JS-CSS/runner/probe совпали. Ограниченное точное GPU-плато319buffers/1184720bytes/12programs/0shaders/8textures после прогревов/10–20 циклов/60 toggles; отдельный normal-motion обзор20s303/1043792/12/0/8. SwiftShader, не физический GPU/поздняя память/закрытие P7. Прерванные и неуспешные попытки сохранены с причинами/пределами в отчёте. Прежние47 научных записей сохранены; только featured двух родителей расширены. Четыре raw SHA совпали с Git-индексом.

E5 целиком не закрыт:435 спутников остаются в каталоге. Формы/карты/вращение, старая научная доводка P1-02B, устройства и приёмка открыты. Краткая память проекта и дневная запись2026-11-12 обновлены/прочитаны обратно. Sites не публиковался, credentials не использовались. Следующий отдельный коммит этого журнала синхронизируется в private GitHub и требует successful CI именно своего итогового SHA.

## cp/20261112-1557-e5b-satellite-catalogue

| | |
|---|---|
| Date | 2026-11-12 15:58 |
| Branch | main |
| Commit | 0aa6d9a |
| Committed now | yes |
| Archive | quasarium_full_20261112-155744_e5b-satellite-catalogue.zip |

E5-B: all465 dated satellite records in UI,30 model links,435 catalogue-only; modal focus/history/pagination and mobile200pct fixes. Verify292 app+11 diagnostic;18 final targeted browser scenarios;24 production captures; bounded GPU/DOM soak. Full74-case CI required for final journal SHA. Sites local only.

Источник0aa6d9a3481a0cfa104e9b0baefe09b15af497de. ZIP SHA-256:A6A03B861D61700A7F583629B46CC4A856945E6DD1745247C96341AE9C72C93D;1699 entries/414.31MB/0 failed entries. Независимая проверка1055 отслеживаемых файлов и10 исходных материалов, archived main/exclusions PASS. Целостность файлов проверена; restore/rebuild остаётся P9.

Verify219 unit+73 integration=292 app,11 diagnostic PASS. Локальный полный74-case до последних исправлений:72 PASS/2 Tab failures; окончательные18 адресных Chromium сценариев /1.4min PASS без retries/skips.467 staged text encoding PASS.24 production PNG просмотрены,200% и запись без модели полноразмерно; SHA кадров/JS-CSS/runner/probe совпали. После3 прогревов/baseline/10/20 циклов каталога303buffers/1043792bytes/12programs/0shaders/8textures; послеCDP GC1document/890nodes/279listeners во всех3 измерениях, usedHeap11203088→11215780→11098428bytes. Это короткая ограниченная проверка в SwiftShader, не поздняя память/VRAM/физические устройства/P7. До исправления200% текста найдены переполнение фоновых кнопок и обрезанная подпись закрытия; исходные кадры/метаданные/логи сохранены. Итоговые проверки не ослаблены.

Научные51 JSON и сам реестр465 неизменны. Всё семейство/поиск/статусы/страницы/источники/ссылки теперь в интерфейсе;435 записей не порождают фиктивных тел/орбит. E5-C/D, старые научные пробелы, финальные материалы, устройства и личная приёмка открыты. Краткая память E5-B/E5-C обновлена/прочитана обратно. Sites не публиковался, credentials не использовались. Новый CI разделяет verify и два изолированных viewport-задания: причина23.6min предыдущего браузерного прогона, не ослабление состава/порогов/retries. После отдельного коммита журнала требуется success всех3 заданий полного74-case набора именно итоговогоSHA.

## cp/20261112-1618-e5b-direct-focus

| | |
|---|---|
| Date | 2026-11-12 16:19 |
| Branch | main |
| Commit | a2f5ad2 |
| Committed now | yes |
| Archive | quasarium_full_20261112-161844_e5b-direct-focus.zip |

E5-B final direct-link focus correction: return to search when no prior row; block scene keys for the complete modal lifetime. Verify292 app+11 diagnostics;8 catalogue scenarios including BODY blur;26 production captures with exact bounded GPU/DOM counters. Full74-case CI required for final journal SHA. Sites local only.

Источникa2f5ad2099dbd5859db48678d3102e92d9c6b029. ZIP SHA-256:8291D20D5F43D704E00EE74516F31A6FDFB29C01FBB71207B9B63EA7DE0BC51D;1742 entries/415.50MB/0 failed entries. Независимая проверка1058 отслеживаемых файлов+10 оригиналов, archived main/exclusions PASS. Проверка целостности, не restore/rebuild.

Первый CI43223014523 для54be41b был успешен:37desktop+37mobile. Дополнительная production-проверка обнаружила BODY-фокус при возврате из прямой ссылки в список; исправление получает собственную квалификацию. Verify219unit+73integration=292app+11diagnostic PASS,8 последних catalogue e2e /40.5s PASS, включая возврат к поиску и Home/стрелки при принудительном blur.467 text encoding PASS.26 production PNG/JS-CSS/runner/probe SHA проверены, все кадры просмотрены; GPU303buffers/1043792bytes/12programs/0shaders/8textures после прогревов/10/20циклов одинаков, CDP GC1document/893nodes/279listeners, usedHeap11243556→11268588→11126016bytes. SwiftShader; P7/поздняя память/физические устройства/владелец остаются открыты.

Научные данные/реестр/51 модель/30 спутников неизменны. Краткая память E5-B/E5-C уже обновлена; технические подробности в отчёте. Sites/credentials не использовались. После отдельного коммита журнала требуется новый successful CI всех3 заданий полного74-case набора именно финального SHA; успех54be41b не выдаётся за проверку коррекции.

## cp/20261112-1938-e5c1-satellite-parameters

| | |
|---|---|
| Date | 2026-11-12 19:38 |
| Branch | main |
| Commit | d249b84 |
| Committed now | yes |
| Archive | quasarium_full_20261112-193803_e5c1-satellite-parameters.zip |

E5-C1: sourced numerical catalogue and cards; E5-C model activation remains open; local only

Source SHA: d249b840d587b01594512f0cd901c0bccbf3ca55. Full ZIP SHA-256:14414FB7360EE1DD3370345D88A5CE1AE03335C27896756C80E5F99A039A5880. Archive audit PASS:1828 entries/0 failures,1085 tracked files+10 originals compared byte-for-byte; archived HEAD matches, runtime/dependencies excluded. Integrity check, not restore/rebuild. Verify296 app+11 diagnostic PASS; local8 existing catalogue scenarios+2 new parameter scenarios PASS after correcting test initialization race. Production10 frames with SHA reviewed, no page errors/overflow. E5-C1 only:51 scene models/30 moons unchanged; orbit adapters and remaining model activation are next. Final journal SHA must pass GitHub CI independently; result queried after synchronization.

## cp/20261112-1942-e5c1-report-final

| | |
|---|---|
| Date | 2026-11-12 19:43 |
| Branch | main |
| Commit | 0f91d00 |
| Committed now | yes |
| Archive | quasarium_full_20261112-194243_e5c1-report-final.zip |

E5-C1 final report: correct full browser count to76; implementation unchanged; local only

Final source SHA:0f91d00dac14153511b8b2b9aaed748c9842ec99. Full ZIP SHA-256:0D7707C83ACB75CAC7D073B5B40318D7E7BF83BBD69933CBC37B82CCADCB67AD. Audit PASS:1840 entries/0 failures,1085 tracked+10 originals exact bytes, archived HEAD/exclusions PASS. This checkpoint corrects only the reported browser count:74 previous+2 new=76. Earlier source/archive retained. Final journal commit receives its own exact-SHA CI check after synchronization.

## cp/20261112-2122-e5c2-neptune-family

| | |
|---|---|
| Date | 2026-11-12 21:22 |
| Branch | main |
| Commit | 1b906d0 |
| Committed now | yes |
| Archive | quasarium_full_20261112-212204_e5c2-neptune-family.zip |

E5-C2: Neptune16,66 models/45 moons; sourced mean-orbit adapters and shared geometry; local only

Source SHA:1b906d07ab22589c1a9a4bebd732f32e7e5c6a2c. ZIP SHA-256:A47B58676A5F5A15473E01FD865E1EC919130D4639350FDBEAC5F1F0A32E93F4. Archive audit PASS:2022 entries/0 failures,1145 tracked+10 originals exact bytes, archived HEAD and exclusions verified. Integrity check, not restore/rebuild. Verify300 app+11 diagnostic PASS. Local12/14 first browser PASS with2 new test locator errors; corrected final4 Neptune cases PASS,8 context/legacy cases PASS. Production24 frames and final JS/CSS/runner SHA checked, no page/shader/overflow/DEV errors. Bounded warmed GPU baseline/5/10 cycles identical318 buffers/1359632bytes/12programs/0shaders/4textures; not final physical-device/VRAM/late-heap qualification. Full80-case GitHub CI must succeed on the final journal SHA after sync.66 models/45 moons/420 catalogue-only; all16 Neptune models are placeholders. Next E5-C3 Uranus; E5-C overall and P1–P9 open. Sites not published.

## cp/20261112-2140-e5c2-expected-identities

| | |
|---|---|
| Date | 2026-11-12 21:41 |
| Branch | main |
| Commit | 68e082b |
| Committed now | yes |
| Archive | quasarium_full_20261112-214037_e5c2-expected-identities.zip |

E5-C2: strict expected model IDs corrected to66; eight regressions pass; runtime unchanged; local only

Final source SHA:68e082b532fcb011c7623bd8fc6ced99757f33d0. ZIP SHA-256:C68141C932DB9790549A3A312AA9D90748B3F0A72A89AB98F69DD0A6D140F858. Audit PASS:2044 entries/0 failures,1148 tracked+10 originals exact bytes; archived HEAD/exclusions PASS. First CI43279337621 on66ee13f had verify success and72 browser PASS/8 FAIL from the stale literal51-ID fixture; all repeated attempts failed on the same15 missing expected IDs. Literal now explicitly includes66 approved IDs, equality preserved; eight addressed desktop/mobile scenarios PASS/36s, typecheck/lint/format PASS. Runtime/build/24 production frames and GPU evidence unchanged and hashes remain valid. Earlier tag/archive/failing logs retained. New full80-case CI must qualify the final journal SHA after sync.

## cp/20261113-1146-e5c3-uranus-family

| | |
|---|---|
| Date | 2026-11-13 11:47 |
| Branch | main |
| Commit | e0f0946 |
| Committed now | yes |
| Archive | quasarium_full_20261113-114621_e5c3-uranus-family.zip |

E5-C3:24 Uranus additions,90 models/69 moons; source frames and historical radii; local only

Source SHA:e0f0946c4b8d2ac9db21035c43524491f53c55ea. Full ZIP SHA-256:81C57E30AA36D49F18186E4965C146E30233229B8F4560D2F331D4A0A4215FA1. Audit PASS:2251 entries/0 failures,1219 tracked+10 originals exact bytes; archived HEAD/exclusions PASS. Integrity only, not restore/rebuild. Verify302 app+11 diagnostic PASS. Local12 context/Neptune/parameter regressions PASS; addressed prototype cases PASS,4 Uranus cases PASS after explicitly checking25+4 pagination. Earlier overlapping dev-server failure and incorrect pagination expectation retained in report logs; no weakened checks. Production24 PNG/build/runner hashes verified and reviewed; bounded warmed GPU baseline/3/5 identical322 buffers/1369008bytes/12programs/0shaders/4textures. Not final physical-device/late-heap qualification. New full84-case CI must pass on the final journal SHA.29 Uranus models,90 total/69 moons/396 catalogue-only. Old5 Uranian scientific records not requalified; P1/E5-D and final visual/owner gates open. Next E5-C4 Jupiter; Sites not published. Concise project/daily memory saved and read back.

## cp/20261113-1924-e5c4-jupiter-family

| | |
|---|---|
| Date | 2026-11-13 19:25 |
| Branch | main |
| Commit | 796e68b |
| Committed now | yes |
| Archive | quasarium_full_20261113-192457_e5c4-jupiter-family.zip |

E5-C4: complete dated Jupiter family with bounded point/surface rendering and sourced mean orbits

Source SHA:796e68b6709f1fb234f83935e803400030f467af. ZIP SHA-256:A60640A9280707589A5C37452792C9C6DBA135E6A45146EF645F98538E71A9B4. Audit PASS:1449 entries/0 failed,1373 tracked+10 originals exact bytes; archived HEAD/exclusions verified. Integrity only, not restore/rebuild. Verify305 app+11 diagnostic PASS,18 local context/Jupiter/Uranus/Neptune cases before final GLSL correction;4 Jupiter cases after correction enforce no shader/WebGL/page errors. Initial reserved GLSL attribute failure retained in report; all24 production frames reshot on corrected build. Build/runner/PNG hashes verified, bounded GPU baseline/3/5 identical360 buffers/1721024bytes/13programs/0shaders/5textures. Not final devices/VRAM/late heap. Full88-case CI must pass on final separate journal SHA; official result and ignored outputs proof are checked after synchronization.201 logical models/180 moons/285 Saturn catalogue-only; Jupiter115 with one far-point draw/max12 visible spheres. Five JPL means/106 unknown radii, new J2000/Laplace/ecliptic adapters; old4 Galileans not scientifically requalified. Final P1/E5-D/visual/owner gates open. Next E5-C5 Saturn. Concise project/daily memory saved/read back. Sites not published. Format:check reports3 unchanged pre-existing style files, lint and changed-file formatting pass.

## cp/20261113-2308-e5c4-mobile-framing

| | |
|---|---|
| Date | 2026-11-13 23:09 |
| Branch | main |
| Commit | 86781f0 |
| Committed now | yes |
| Archive | quasarium_full_20261113-230847_e5c4-mobile-framing.zip |

E5-C4: fix short mobile framing and catalogue-only fixture after full CI; reshot production evidence

Source SHA:86781f006e5a1b485d3c50e5a60737a2afc02a28. Full ZIP SHA-256:A32C0F5341710645B2C8CB9FF38DA999C2505404242DD344D2A0B52D7C9B391D. Audit PASS:1509 entries/0 failed,1379 tracked+10 originals exact bytes; archived HEAD/exclusions verified. Integrity only, not restore/rebuild. Previous CI43462780059/e35e6f5 failed: desktop43 passed/1 failed, mobile39 passed/5 failed. Official annotations preserved in E5-C4 report. Catalogue-only fixture moved from newly activated Jupiter51 to unmodeled SaturnS2009S1; no assertions weakened. Actual short-mobile framing regression fixed by shortening constant footer and preserving scientific explanations in cards, restoring water/Sun contrast and Earth/Moon LOD. All8 catalogue cases,4 addressed mobile cases,20 full mobile surface/prototype cases PASS; verify305 app+11 diagnostics repeated PASS. All24 production frames reshot/reviewed at1600×1000/393×727; SHA/build/runner checked. Bounded warmed GPU baseline/3/5 identical360 buffers/1721024bytes/13programs/0shaders/4textures. New final journal SHA requires successful full88-case CI; previous failed run not accepted/relabelled. Same201 logical bodies/180 moons/285 Saturn-only records; scientific JSON and intended next E5-C5 unchanged. Sites not published. Late heap/real devices/final owner acceptance remain open; concise memory state/queue already saved/read back. Logs may be verified via official Playwright summary annotations if raw Azure log redirect still times out.

## cp/20261114-0022-e5c5-saturn-family

| | |
|---|---|
| Date | 2026-11-14 00:23 |
| Branch | main |
| Commit | b8b07e5 |
| Committed now | yes |
| Archive | quasarium_full_20261114-002249_e5c5-saturn-family.zip |

E5-C5: dated Saturn family293; full465 moon activation with bounded rendering and scientific frame checks

Source SHA:b8b07e5479d1e498f4e8bdb505de102323180571. ZIP SHA-256:95FAD627654F2101E8474E09E394515B01C0CA0BF59B6E8FEB341ABF25D44571. Audit PASS:2238 entries/0 failed,1707 tracked+10 originals exact bytes; archived HEAD/exclusions verified. Integrity only, not restore/rebuild. Verify310 app+11 diagnostic PASS;486 bodies/465 moons, no catalogue-only identities in frozen2026-10-28 set. Added285 Saturn models/293 totalfamily;284 newmeanorbits+S2009S1 explicitly static/noorbit. Fiveindependentnormalchecks inclPhoebe+SAT480fractionalepoch,8oldscientificJSONbytepreserved,8JPLmeans/277unknownradii. Sharedgeometries+onepointdraw/family+12spherebudget, boundedstaticS1slot/pericenteraboverings, limitedsidebarwithfullsearch/catalogue; avoidunnecessarywholeworldcamerarecompute.24localcontext/catalogue/Earth/SuncasesPASS; final19mobileprototype/Jupiter/SaturnPASSsequentially after earlier shared-server ERR_CONNECTION_REFUSED (not accepted). Production24PNG1600×1000/393×727/build/runnerhashesreviewed; GPUbaseline/3/5 exactly279buffers/1267632bytes/13programs/0shaders/5textures, boundedsoftwareonly. Newfull92-caseCI mustpassonfinalseparatejournalSHA; officialjobannotations+ignoredoutputsproof verifyresult. Memoryproject/dailyconcise state/nextE5-D saved/readback. ScientificE5-D/P1/finalmaterials/effects/devices/lateheap/owneracceptanceopen. Sitesnotpublished.

## cp/20261114-1352-e5d-system-audit

| | |
|---|---|
| Date | 2026-11-14 13:53 |
| Branch | main |
| Commit | b67a6e4 |
| Committed now | yes |
| Archive | quasarium_full_20261114-135233_e5d-system-audit.zip |

E5-D: reconcile 486 bodies and all 465 dated satellites across 13 families; scientific dispositions and legacy-orbit priority; 313 app tests and production UI QA; local only

Source SHA:b67a6e4cc4c9ab44dfe6b0df847158d290836c68. ZIP SHA-256:17C4C893505CDAB3B990740C976B0B05E8D616E618B5FBB368ADB6B70B34B5D8. Archive audit PASS; exact tracked/original bytes, archived main HEAD and exclusions checked; see outputs/e5d-archive-audit.json. Integrity only, not a fresh restore/rebuild. E5-D:486 bodies/465 moons/13 families match frozen2026-10-28 membership and all featured sets;5 schematic placements remain explicit. Cross-family offline audit and3 meaningful tests added;313 app(240unit+73integration)+11diagnostic PASS, build/typecheck/lint/source guards PASS; encoding965files PASS. Production4PNG1600×1000/393×727 reviewed and build/runner/frame SHA verified,0page/shader/overflow/DEV errors. Browser installed pinned131 from official current CDN at120s network timeout after stale-mirror failures; browser test thresholds unchanged. Initial mobile test hidden locator corrected to explicit schematic card; failed attempt not accepted. Current status/pointers/implemented-local component corrected; no scientific JSON changes. Memory concise state/next P1-02B saved and read back. Next16 legacy orbits/48 angles and15 plane adapters, then dated counts/other dispositions; P1 and P2–P9 open. Sites not published. Full92-case CI must pass for the separate final journal SHA; official check-runs/annotations and ignored outputs/e5d-final-proof.json record exact result.

## cp/20261114-1720-p1-02b-legacy-orbits

| | |
|---|---|
| Date | 2026-11-14 17:21 |
| Branch | main |
| Commit | d6b214b |
| Committed now | yes |
| Archive | quasarium_full_20261114-172013_p1-02b-legacy-orbits.zip |

P1-02B-1: qualify16 legacy mean orbits and15 frame adapters; exact non-orbit preservation;16 independent normal checks;318 app tests and44 production frames; local only

Source SHA:d6b214b5f00860741e1b334d11d7c28986eb0e1a. ZIP SHA-256:AD36B501BB2076DB3473FC5D7457334D8238616057BAEE0FD2FA4D617DA516A0. Archive audit PASS:2518 entries/0 failed;1809 tracked+10 originals exact bytes, archived HEAD/exclusions verified. Integrity only, not fresh restore/rebuild. P1-02B-1:16 full frozen source mean-orbit tuples/48 missing angles/16 epochs/15 plane adapters; all16 independent Horizons normal/sign gates accepted, no phase retuning. Physical/environment/names/non-orbit provenance/other TODO preserved from exact baselines. Stable epoch-delta arithmetic fixes clock cancellation; original strict10mm closure gate retained. Historical168-TODO and C5 byte guards use archived old records for intentional requalification. Verify318 app(245unit+73integration)+11diagnostic PASS; extra strict5legacy tests PASS, encoding990files PASS. Production44PNG1600x1000/393x727 reviewed, runner/build/frame hashes verified;0page/shader/overflow/DEV errors. Initial source-count/clock and test-route assumption failures retained in outputs, not accepted. Full catalogue486/465 unchanged,460 explicit mean orbits+5 schematic;1637 TODO/6609 missing-fields inventory/104 historical undeclared gaps remain. Concise memory state/nextcounts saved/readback. P1 overall/P2-P9/final visuals/devices/lateheap/owneracceptance open. Sites not published. Full92-case CI must pass exact final separate journal SHA; official check-runs/annotations and outputs/p1-legacy-final-proof.json record result.

## cp/20261114-2221-p1-02b-parent-counts

| | |
|---|---|
| Date | 2026-11-14 22:22 |
| Branch | main |
| Commit | 1dd0d00 |
| Committed now | yes |
| Archive | quasarium_full_20261114-222132_p1-02b-parent-counts.zip |

P1-02B-2: six parent confirmed counts dated2026-10-28 with exact sources and preserved unrelated data;320 app tests and production catalogue checks; local only

Source SHA:1dd0d00c2fcb435b8e8a62789a31b55e41951911. ZIP SHA-256:4B7E8C3B68C9C2C7CE5F2B22188045F15F5E647152C05B823EEAF30DE03E7830. Audit PASS:2600 entries/0 failed;1829 tracked+10 originals exact bytes, archived HEAD/exclusions checked. Integrity only, not restore/rebuild. P1-02B-2:6 dated confirmed parent counts from exact frozen2026-10-28 raw NASA/JPL sources;12 count/date fields+12 provenance,6 TODO closed; unrelated fields/featured/other7host dates unchanged. Offline source and full metadata/count reconciliation guarded;6 before snapshots exact SHA. Historical168TODO baseline retained; current1631TODO/6597missing/98undeclared. Verify320app(247unit+73integration)+11diagnostic/build/lint/typecheck/sourceguards PASS; extra strengthened count-checker PASS; encoding1004files PASS. Production12familychecks acrossdesktop/mobile+4reviewedPNG1600x1000/393x727, source-link visible; all runner/build/frame hashes checked,0page/shader/overflow/DEV errors. Initial test-only mobile open-card overlay flow corrected by closingcard; no app/assertion weakening. Scientific counts not current-world census nor model count. SourceURLregistry/generatedREADME corrected. Concise memory saved/readback. Next physical data/dispositions, P1overall/P2-P9/devices/lateheap/owneracceptance open. Sites not published. Exact separate final journal SHA must pass92browserCI with official check-run annotations; outputs/p1-counts-final-proof.json records final result.

## cp/20261116-1553-model-handoff-context

| | |
|---|---|
| Date | 2026-11-16 15:54 |
| Branch | main |
| Commit | ca736bb |
| Committed now | yes |
| Archive | quasarium_full_20261116-155342_model-handoff-context.zip |

Central self-contained project knowledge for next model; full documentation archive,54 vault sections migrated, verified indexes and provenance; app unchanged, local only

Source SHA:ca736bbe06417c6569a66c89e249cd239032fc2f. ZIP SHA-256:9021F03274B394C4118D7FF918F43BEEC0BD73AEE52A8F14E49124ABA53CF37A. Archive audit PASS:3109 entries/0 failed;2156 tracked+10 originals exact bytes; archived HEAD and exclusions verified. Integrity only, not fresh restore/rebuild. Owner-requested model handoff: root START-HERE/PROJECT-HANDBOOK and PROJECT-CONTEXT;289 document/evidence snapshots incl36 selected proofs/reviews,680 media links, inventory/local-original SHA index. Vault project note+54project sections+targeted references exported into21 fragment files;20source notes migrated/readbackPASS, unrelated sections and canonical rules/profile/.obsidian preserved; external vault now pointer only.10 old clipboard temporary attachments unavailable, explicitly disclosed; available originals indexed, not fabricated. Active entrypoints/rules clarify latest owner decisions vs historical Opus/Kimi/no-remote/oldscope/scenes. Manifest/hash/link/memory checks and lintPASS; encoding1320filesPASS. No app/scientific/visual changes; prior functional SHA244e023 remains P1-02B-2(320app+11diagnostic+92browser). Context integrity added to CI/verify. Next physical-data/dispositions then P2-P9; Sites not published, no credentials requested. Separate final journal SHA must pass fullCI; GitHub official checks/annotations plus outputs/handoff-final-proof.json capture final result. The central package is a dated snapshot; final handoff CI is looked up by current final Git HEAD, not confused with archived functional proofs.

## cp/20261117-0941-p1-03-visual-content

| | |
|---|---|
| Date | 2026-11-17 09:41 |
| Branch | main |
| Commit | 726ef9c |
| Committed now | yes |
| Archive | quasarium_full_20261117-094114_p1-03-visual-content.zip |

P1-03: 19 observed surface maps + disclosed procedural models for the other 467 bodies, atmosphere halos, reader-first body card with NASA-pinned facts, NSSDCA environment layer for 8 planets/Moon/Pluto, Kuiper Belt + schematic heliosphere and Oort Cloud layers. Checks: 323 unit/integration, 11 diagnostic, 92 e2e, all data checks PASS. Performance not measured; owner review open. Local only, Sites not published.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

Source SHA:726ef9c. ZIP SHA-256:57C23258F85413E9589AC0E2E0BEDAE258E4A857CE5A75402A4749E096417F07. Archive audit PASS: 2367 entries/0 failed (zip testzip); 2276 tracked files byte-exact except CHECKPOINTS.md (journal appended after archiving, expected); 13 reduced 4096 px surface masters included. Integrity only, not fresh restore/rebuild. Originals of the 13 new maps (~2.6 GB) are deliberately not kept by owner decision 2026-11-17; their URL, size and SHA-256 are pinned in assets/licenses/surface-provenance.json. Checks at source SHA: typecheck/lint/lint:diagnostics PASS; 323 unit+integration, 11 diagnostic; 92 Playwright (46 desktop+46 mobile, local, 0 failed/flaky/skipped/retries); build PASS; all 19 data/asset/context checks PASS incl. new check:factsheet. Performance (FPS/draw calls/heap/VRAM) NOT measured for the new materials; owner review open (Q13). Next: comets (F2). Local only; Sites not published; no credentials requested. GitHub CI result must be checked for the final journal SHA.

## cp/20261117-1522-p1-04-navigation-labels

| | |
|---|---|
| Date | 2026-11-17 15:23 |
| Branch | main |
| Commit | 61ec95e |
| Committed now | yes |
| Archive | quasarium_full_20261117-152228_p1-04-navigation-labels.zip |

P1-04: stable labels, no Saturn moon flicker, categorised panel with notable moons and expandable families, hover group highlight with caption, Pluto map tint and soft imaging edge, memoised markers and per-tick position cache. 329 unit/integration, 92 e2e. Drag ~5 to ~17 fps on software WebGL. Local only.

## cp/20261117-1637-p1-05-focused-atlas

| | |
|---|---|
| Date | 2026-11-17 16:38 |
| Branch | main |
| Commit | b14c0fb |
| Committed now | yes |
| Archive | quasarium_full_20261117-163748_p1-05-focused-atlas.zip |

P1-05 (ADR-0008): focused atlas of 41 bodies; 445 lesser moons and small bodies removed with the satellite catalogue; only the main belt and Kuiper belt remain, volumetric and visible up close without shimmer; camera tracks orbiting moons and time slows while a system is inspected. 306 unit, 62 e2e, verify PASS. JS heap 73 to 45 MB. Local only.

## cp/20261117-1700-p1-06-home-page

| | |
|---|---|
| Date | 2026-11-17 17:01 |
| Branch | main |
| Commit | 8a63ff3 |
| Committed now | yes |
| Archive | quasarium_full_20261117-170059_p1-06-home-page.zip |

P1-06 (ADR-0009): site home page at / with a hero rendered from the atlas, fact of the day from sourced highlights and section cards (atlas + three upcoming); atlas overview moved to /atlas, body links unchanged, atlas lazy-loaded so the home page ships without Three.js. 309 unit, 66 e2e, verify PASS. Local only.

## cp/20261117-1936-p1-07-reader-cards

| | |
|---|---|
| Date | 2026-11-17 19:36 |
| Branch | main |
| Commit | bad39e0 |
| Committed now | yes |
| Archive | quasarium_full_20261117-193602_p1-07-reader-cards.zip |

P1-07: reader cards for all 41 bodies - 121 NASA-sourced facts (17 new pinned snapshots), portrait header with chips, numbered facts, true-ratio size comparison with Earth or the Moon, icon tiles; fixed the Sun fact-of-the-day link. 310 unit, e2e green, verify PASS. Local only.

## cp/20261117-2010-p1-08-eclipse

| | |
|---|---|
| Date | 2026-11-17 20:11 |
| Branch | main |
| Commit | 9bcca33 |
| Committed now | yes |
| Archive | quasarium_full_20261117-201059_p1-08-eclipse.zip |

P1-08 (ADR-0010): interactive solar eclipse lesson at /eclipse - Earth shading computed per surface point at real scale from atlas data (total/annular/partial/none), drawn scene with true Earth-Moon size ratio, Moon position, node and distance controls, view from Earth; linked from home and Sun/Moon cards. 317 unit, e2e green, verify PASS. Local only.

## cp/20261117-2022-p1-09-russian-sources

| | |
|---|---|
| Date | 2026-11-17 20:22 |
| Branch | main |
| Commit | 7412a71 |
| Committed now | yes |
| Archive | quasarium_full_20261117-202221_p1-09-russian-sources.zip |

P1-09: first Russian source - IKI RAS mission pages pinned by SHA; card section 'How it was explored: Russia's contribution' for Mercury, Venus, the Moon and Mars (10 evidence-checked items). Roscosmos unreachable on 2026-11-17 (bot challenge, 504), not cited. 319 unit, 70 e2e, verify PASS. Local only.

## cp/20261117-2047-p1-10-eclipse-tour

| | |
|---|---|
| Date | 2026-11-17 20:47 |
| Branch | main |
| Commit | 357fe00 |
| Committed now | yes |
| Archive | quasarium_full_20261117-204711_p1-10-eclipse-tour.zip |

P1-10: eclipse page opens with a 7-step guided tour (camera poses, slow motion, captions), free play afterwards; example eclipse over European Russia (June solstice tilt, Moscow longitude, node solved for 56N); shadow cones end where the axis meets Earth; narration script. 320 unit, 70 e2e, verify PASS. Local only.

## cp/20261117-2133-p1-12-sgr-a

| | |
|---|---|
| Date | 2026-11-17 21:34 |
| Branch | main |
| Commit | 5050cc4 |
| Committed now | yes |
| Archive | quasarium_full_20261117-213359_p1-12-sgr-a.zip |

P1-11 eclipse voice narration and Sun-Moon-shadow alignment; P1-12 Sagittarius A* lab (ray-traced Schwarzschild model, pinned sources, unlinked route /lab/sgr-a)

## cp/20261118-0040-p1-13-sun-realism

| | |
|---|---|
| Date | 2026-11-18 00:41 |
| Branch | main |
| Commit | 6ef2e02 |
| Committed now | yes |
| Archive | quasarium_full_20261118-004058_p1-13-sun-realism.zip |

P1-13 more realistic Sun: photosphere-v2 with measured limb darkening, granules, spot groups, faculae; one corona/glow/chromosphere/prominence shell

## cp/20261208-0114-github-showcase

| | |
|---|---|
| Date | 2026-12-08 01:14 |
| Branch | main |
| Commit | 8b00a45 |
| Committed now | yes |
| Archive | quasarium_full_20261208-011401_github-showcase.zip |

Bilingual Quasarium project page, 29 annotated captures and an illustrated gallery with links to original images.
