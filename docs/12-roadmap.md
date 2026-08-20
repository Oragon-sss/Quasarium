# 12 · Дорожная карта, фазы и gates

> Оценки — **проектные ориентиры, а не обещания**. Ключевой gate — прохождение критериев приёмки, а не календарная дата.

---

## 1. Сводный план

| # | Фаза | Ответственный | Результат | Оценка |
|---:|---|---|---|---:|
| 0 | Documentation & Foundation | **Opus** | документация, правила, бэкапы, задания Kimi | 0.5–1 день |
| 1 | Repository bootstrap | **Opus** | стек, CI, тестовый скелет, dev-окружение | 0.5–1.5 дня |
| 2 | Visual discovery | **Kimi** | 10 Солнц + 10 wallpapers + UI-направления | 1–3 дня |
| 3 | Scientific data foundation | **Opus** | схема, набор данных, provenance, sync | 2–4 дня |
| 4 | Engine · camera · scale | **Opus** | рабочая машина `Solar ↔ Planet ↔ Body` | 3–6 дней |
| 5 | AssetManager · LOD | **Opus** | ленивая загрузка, кеш, disposal, LOD | 2–4 дня |
| 6 | Solar System scene | **Kimi**, review Opus | production-вид системы | 4–8 дней |
| 7 | Planet System scenes | **Kimi + Opus** | планеты + основные спутники | 4–8 дней |
| 8 | Body Detail · Inspector | **Kimi + Opus** | детальный вид Луны, Европы, Титана | 3–5 дней |
| 9 | Menu · search · mobile | **Kimi**, review Opus | полная оболочка интерфейса | 3–6 дней |
| 10 | Visual polish | **Kimi** | утверждённые golden views | 2–5 дней |
| 11 | Performance hardening | **Opus** | бюджеты соблюдены на всех классах устройств | 2–4 дня |
| 12 | Tests · accessibility | **Opus**, правки Kimi | стабильный RC-набор проверок | 2–5 дней |
| 13 | Release candidate | **Opus**, приёмка Product Director | разворачиваемый MVP | 1–3 дня |

Суммарный ориентир при параллельной работе агентов: **6–10 недель** до серьёзно отполированного MVP.

Фазы 2 и 3 идут параллельно: Kimi занимается визуальным discovery, пока Opus строит данные. Это единственный длинный параллельный участок в начале.

---

## 2. Gates — что обязано работать после каждой фазы

### После фазы 1 (Bootstrap)

```text
pnpm install → pnpm dev → открывается пустая сцена с работающим Canvas
pnpm test → зелено (пусть даже на одном тесте)
pnpm build → собирается
CI проходит все шаги
```

### После фазы 3 (Data)

```text
Все тела MVP есть в src/data/bodies/
Валидатор проходит
Каждое непустое поле имеет provenance
Diff набора данных читаем человеком
```

### После фазы 4 (Engine) — **главный ранний gate**

```text
Solar System → Earth → Moon → back → Earth → back → Solar System
```

работает целиком. **Пусть даже на серых placeholder-сферах без единой текстуры.** Красивая вращающаяся Земля без работающего перехода масштабов — это не прохождение gate.

Дополнительно:

```text
URL отражает состояние и восстанавливает его
Кнопка «назад» браузера = zoomOut()
Переходы не размонтируют Canvas
Клавиатурный проход работает
```

### После фазы 5 (Assets · LOD)

```text
20 циклов Earth → Moon → Earth не увеличивают JS heap и оценку GPU-памяти
Не загрузилась 4K → объект жив на 2K
LOD переключается без мигания у границ
```

### После фазы 7 (Planet Systems)

```text
Solar System → Jupiter → Europa
Solar System → Saturn  → Titan
```

работают **тем же engine API**, что и путь Земля–Луна. Специальные случаи в коде под конкретную планету — признак провала фазы.

### После фазы 10 (Visual polish)

Стабильные golden screenshots:

```text
Solar System            Earth selected          Earth System
Moon Detail             Jupiter System          Europa Detail
Saturn System           Search open
Mobile Solar System     Mobile Body Detail
```

### После фазы 13 (RC)

Полный чек-лист приёмки из [02-product-scope.md](02-product-scope.md), раздел 6.

---

## 3. Формат завершения фазы

Каждая фаза заканчивается отчётом по шаблону `docs/reports/templates/opus-phase-report.md`:

```markdown
# Phase Report — <name>

Status: PASS | PASS WITH NOTES | REWORK
Owner:
Reviewer:
Date:
PR:

## Что сделано
## Checklist
## Изменённые файлы
## Screenshots / video
## Tests
## Performance
## Data / licenses
## Risks / known limitations
## Decision log
## Следующий шаг
```

И **контрольной точкой**:

```bash
powershell -ExecutionPolicy Bypass -File scripts/checkpoint.ps1 -Name "phase-04-engine" -Message "Машина масштабов работает end-to-end"
```

---

## 4. Реестр рисков

| Риск | Вероятность | Влияние | Митигация |
|---|---|---|---|
| Солнце не удаётся сделать правдоподобным | средняя | высокое | 10 направлений discovery, критерии reject, ранняя фиксация выбора |
| Утечки GPU-памяти при переходах | высокая | высокое | явный disposal, refcount, тест 20 циклов в CI |
| Просадка FPS на mobile | высокая | среднее | лестница деградации, adaptive quality, ранние замеры на reference-устройствах |
| Kimi трогает `src/core/**` | средняя | среднее | жёсткие границы владения, review Opus, CODEOWNERS-подобное правило |
| Данные с неясным происхождением | средняя | высокое | обязательный provenance, валидатор в CI |
| Ассеты ESA с неясной лицензией | средняя | высокое | `unclear = blocked`, использование только как референс |
| Потеря работы (диск, ошибка команды) | низкая | критическое | три уровня защиты, регламент проверки восстановления |
| Расползание scope | **высокая** | высокое | явный список «не входит», решение о scope только у Product Director |
| Долгоживущие ветки и конфликты слияния | средняя | среднее | короткоживущие ветки, частые merge в `main` |
| Мигание LOD на границах | средняя | низкое | гистерезис 10–20%, визуальные тесты |

**Самый недооценённый риск — расползание scope.** Не «сделаем ещё карликовые планеты, это же быстро», а сначала довести Земля→Луна до уровня, ради которого проект существует.

---

## 5. Что происходит после MVP

Расширение — строго по порядку, каждый шаг после того, как предыдущий стал хорошим продуктом:

```text
Dwarf planets → Asteroid belt → Comets → Space missions → Nearby stars → Milky Way → Universe
```

Технические долги, сознательно отложенные до после-MVP:

- переход с кеплеровской аппроксимации на SPICE-точность;
- Git LFS для тяжёлых исходников;
- серверный слой (сейчас всё статическое);
- мультиязычность сверх RU/EN;
- посадка на поверхность и режим корабля.
