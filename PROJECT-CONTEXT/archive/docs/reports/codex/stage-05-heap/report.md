# Этап 5 Codex · итерация 2 — длительный прогон и удерживающие ссылки

Дата: 2026-10-08. Диагностическая итерация после исправления GPU-буфера орбиты. Это не завершение performance-hardening или всей исторической фазы 5.

## Результат

В трёх независимых свежих browser contexts выполнены 120 + 300 + 300 циклов Земля → Луна → Земля: 720 циклов / 1440 смен маршрута. Ошибок страницы нет. После первых 10 циклов во всех точках неизменны 1 document, 215 DOM nodes, 711 event listeners и около 1 223 990 bytes backing storage. Это более узкие признаки стабильности, чем доказательство отсутствия всех утечек.

JS usedSize после принудительного GC всё ещё монотонен. Однако сравнение снимков устанавливает состав прироста: преимущественно V8 code, а не накопление обычных JS объектов/замыканий. Прирост native-объектов отдельно включает browser Performance buffers и DevTools InspectorNetworkAgent. Переписывать AssetManager, очищать историю или снижать качество ради этого измерения оснований пока нет.

## Методика и воспроизводимость

Production HTTP preview :4173, Edge 154.0.4258.62 на прежнем i5-12400F / RTX 3060 Ti; desktop 1440×960, reducedMotion=no-preference, обычный HTTP cache. Не hosted Sites, не физический телефон и не измерение driver VRAM. `scripts/heap-soak.mjs` подключается к отдельному QA-браузеру CDP :9338, создаёт свежий context и нажимает реальные кнопки «Луна» / «Назад». Перед каждым замером — 4.5 секунды для grace-period AssetManager и cleanup, затем forced GC. После последнего цикла — ещё 45 секунд без навигации, три GC/замера. Нет WebGL wrapper, PerformanceObserver и dev-диагностики приложения.

Даже этот минимальный вариант **не свободен от влияния проверки**: Playwright/CDP загружает UtilityScript, включает DevTools-инструменты; GC и heap snapshots тоже меняют режим работы браузера. Отсутствие внешней WebGL-обёртки не означает отсутствие всей диагностической нагрузки. Абсолютные значения нельзя напрямую сравнивать с ~31 MB инструментированного baseline, приписывая разницу приложению.

Приложение не менялось: базовый Git SHA `92f062665a45a0dcf57c2e5b570849caa0fe2026`. После полного verify хеши четырёх production JS/CSS совпали с `stage-05-baseline/measurements.json`, включая index-ZpamyQOE.js. Новые изменения — измерительные скрипты, их тест/CI и документация. Первые два JSON получены до добавления поля method; условия описаны выше. Третий JSON содержит явные method/snapshotCycles.

Повторение после production build/preview и запуска отдельного собственного Edge с remote-debugging-port=9338 (не пользовательский профиль):

```powershell
$env:HEAP_LABEL='late-300'
$env:HEAP_CYCLES='300'
$env:HEAP_SNAPSHOTS='1'
$env:HEAP_SNAPSHOT_CYCLES='120,300'
node scripts/heap-soak.mjs
node scripts/heap-diff.mjs .sites-runtime/heap/late-300-120.heapsnapshot .sites-runtime/heap/late-300-300.heapsnapshot docs/reports/codex/stage-05-heap/late-diff.json
```

Для контроля без снимков: другой HEAP_LABEL, HEAP_SNAPSHOTS=0. LABEL допускает только безопасные символы имени; CYCLES — 20…1000, кратное 20. Скрипт отключается от браузера, но не завершает чужие процессы; запуск/остановка собственного QA Edge выполняются отдельно.

## Числа

| Прогон | 20 циклов, bytes | 120 | 300 | После 45 секунд покоя |
|---|---:|---:|---:|---:|
| minimal-120, снимки 20/120 | 6 825 696 | 7 680 340 | — | 7 755 524 |
| minimal-300-no-snapshots | 6 821 700 | 7 666 968 | 8 366 548 | 8 434 796 |
| late-300, снимки 120/300 | 6 821 624 | 7 685 352 | 8 382 864 | 8 451 424 |

Это Runtime.getHeapUsage usedSize после GC. История доходит до 50 записей, ResourceTiming — до 250; далее оба счётчика постоянны, но heap продолжает расти. Покоя недостаточно, чтобы объявить рост устранённым. Независимый 300-cycle контроль без снимков воспроизводит тренд, поэтому сами snapshots не являются его единственной причиной.

## Что удерживается

`heap-diff.mjs` декодирует node/edge metadata, сравнивает **чистые изменения** totals по type/name и отдельно новые surviving IDs. Замена старого объекта новым не объявляется приростом. Для примеров строится кратчайший путь к synthetic root с исключением weak edges. Это shallow bytes, **не dominator retained size**; примеры из верхних групп не являются полным доказательством причинности или исчерпывающим аудитом всех объектов. Длинные имена в группах сокращены до 100 символов.

| Категория снимка | Чистый прирост 20→120 | Чистый прирост 120→300 |
|---|---:|---:|
| code | +797 492 bytes | +662 488 bytes |
| native | +418 512 | +179 836 |
| обычные object | +5 объектов / +84 bytes | +2 / +36 |
| closure | 0 / 0 | 0 / 0 |
| array | 0 объектов / +5276 bytes | 0 / −8624 bytes |

Сумма размеров heap snapshot включает native и другие категории и **не равна** Runtime usedSize; эти две метрики не смешиваются в проценты. Равные итоговые количества также не исключают смену состава объектов.

- Code: InstructionStream, TrustedByteArray, ProtectedFixedArray и связанные V8 structures. Ранние примеры ведут к живым статическим функциям AssetManager/Three; поздние — к Playwright UtilityScript.jsonValue/_promiseAwareJsonValueNoThrow и engine.reportTransitionComplete. Это код выполнения, не очередь неосвобождённых экземпляров сцены. Состав совместим с компиляцией/прогревом; конкретная JIT tier и конечное плато не установлены.
- ResourceData: корень V8InspectorSessionImpl → DevToolsSession → InspectorNetworkAgent → NetworkResourcesData. Поздний прирост 378 records / 108 864 bytes относится к инспектору браузера, а не Map AssetManager.
- DOMRectReadOnly/LayoutShiftAttribution: Window → Performance → LayoutShift buffer; PerformanceResourceTiming также удерживается Performance. Позднее добавляются EventTiming/LCP/LongAnimationFrame browser records. Нельзя объявлять их компонентной утечкой по совпадению с переходами.
- Пути через console.error отражают общий lexical context production bundle и живые функции; наличие такого пути само по себе не доказывает накопление console errors. Ошибки страницы отсутствуют.

`minimal-diff.json` и `late-diff.json` сохраняют агрегаты и примеры путей. Сырые снимки лежат только в игнорируемом `.sites-runtime/heap`: не включены в Git, Site или полный ZIP. Новый искусственный тест проверяет замену IDs, отрицательное изменение исчезнувшего класса, согласование totals и исключение weak paths.

## Приёмка и следующий шаг

В измеренном сценарии не обнаружено накопления обычных JS объектов, замыканий, DOM/listeners или backing storage после прогрева. Это полезное уточнение прежнего baseline, **не утверждение «всех JS-утечек нет»**. Формальный критерий docs/07 остаётся открытым: общий usedSize не стабилизировался, обычный посетитель без Playwright/DevTools и другие сценарии ещё не исследованы. Следующий адресный контроль — навигация через минимальный CDP Input без UtilityScript/Network-agent и поздние снимки, затем LOD/KTX2 по измеренным размерам текстур; physical mobile отдельный.

168 unit/integration тестов и 1 тест диагностического анализатора; типы, оба lint, production build, лицензии, данные и кодировка прошли. Прежние предупреждения большого Three chunk и Multiple instances of Three.js в integration остались. Полный browser suite будет проверен GitHub Actions для точного итогового SHA; длительный soak не включён в CI как непереносимый аппаратный порог.

Sites read-only проверен: active, прежний project_id, только 1 разрешённый владелец, 0 групп/внешних посетителей. App bundle неизменен, поэтому повторная публикация не делалась; действующая закрытая версия 8 сохранена. URL: https://quasarium.orionelz.chatgpt.site.

Отчёт/STATUS/решения, checkpoint, полный ZIP с SHA-256 и исходными картами, отдельный коммит CHECKPOINTS.md, scripts/sync-github.ps1, сверка всех тегов и Actions точного SHA — обязательны при сдаче. Проверка нового ZIP не заявляется полноценным восстановлением/сборкой; носитель D: остаётся общим.
