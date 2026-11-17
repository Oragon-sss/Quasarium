import { z } from 'zod';
import type { CelestialBody } from '../src/data/schema/celestialBody';
import { surfaceMaps } from '../src/visual/bodies/surfaceMaps';
import { hasRingModel } from '../src/core/scale/ringLayout';

const text = z.string().min(1);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const atlasPlanSchema = z
  .object({
    reviewedAt: date,
    scopeDecision: z.enum(['pending-owner', 'expanded-21-approved', 'solar-system-expansion-approved']),
    expansion: z
      .object({
        approvedAt: date,
        dwarfs: z.array(z.object({ id: text, name: text }).strict()).min(1),
        satellites: z
          .object({
            coverage: z.literal('all-confirmed'),
            detailing: z.literal('staged'),
            hosts: z.array(text).min(1),
            census: z.literal('dated-source-snapshot-required'),
          })
          .strict(),
        components: z.array(
          z
            .object({
              id: text,
              name: text,
              state: z.enum(['planned', 'deferred', 'implemented-local']),
              implementation: z
                .string()
                .regex(/^docs\/reports\/codex\/[a-z0-9-]+\/report\.md$/)
                .optional(),
              package: text,
              deliverable: text,
            })
            .strict(),
        ),
      })
      .strict()
      .optional(),
    evidence: z.record(text),
    sources: z.array(z.object({ id: text, url: z.string().url(), scope: text, reviewedAt: date }).strict()),
    proposed: z.array(
      z
        .object({
          id: text,
          name: text,
          parentId: text,
          sourceId: text,
          dataFile: z
            .string()
            .regex(/^docs\/atlas\/drafts\/[a-z]+\.json$/)
            .optional(),
        })
        .strict(),
    ),
    bodies: z.array(
      z
        .object({
          id: text,
          package: text,
          liveMaterial: z.enum(['placeholder', 'mapped', 'procedural']),
          visualPlan: text,
          open: text,
        })
        .strict(),
    ),
  })
  .strict();
export type AtlasPlan = z.infer<typeof atlasPlanSchema>;

export function validatePlan(plan: AtlasPlan, bodies: CelestialBody[]): string[] {
  const errors: string[] = [];
  if (plan.scopeDecision !== 'pending-owner' && !plan.evidence['scopeDecision'])
    errors.push('approved scope requires owner decision evidence');
  const unique = (ids: string[], group: string): Set<string> => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errors.push(`${group}: duplicate ${id}`);
      seen.add(id);
    }
    return seen;
  };
  const ids = unique(
    bodies.map((body) => body.id),
    'catalogue',
  );
  const planned = unique(
    plan.bodies.map((body) => body.id),
    'plan',
  );
  const sources = unique(
    plan.sources.map((source) => source.id),
    'sources',
  );
  unique(
    plan.sources.map((source) => source.url),
    'source URLs',
  );
  unique(
    plan.proposed.map((body) => body.id),
    'proposed',
  );
  if (plan.scopeDecision === 'solar-system-expansion-approved' && !plan.expansion)
    errors.push('expanded Solar System requires explicit scope');
  if (plan.expansion) {
    if (plan.scopeDecision !== 'solar-system-expansion-approved')
      errors.push('expansion requires matching owner decision');
    unique(
      plan.expansion.components.map((row) => row.id),
      'components',
    );
    for (const row of plan.expansion.components)
      if (row.state === 'implemented-local' && !row.implementation)
        errors.push(`component implementation requires evidence: ${row.id}`);
    const dwarfs = unique(
      plan.expansion.dwarfs.map((row) => row.id),
      'dwarfs',
    );
    unique(plan.expansion.satellites.hosts, 'satellite hosts');
    const dwarfsImplemented =
      plan.expansion.components.find((c) => c.id === 'dwarf-planets')?.state === 'implemented-local';
    for (const id of dwarfs) {
      if (ids.has(id) && !dwarfsImplemented) errors.push(`planned dwarf already active: ${id}`);
      if (dwarfsImplemented && !bodies.some((body) => body.id === id && body.kind === 'dwarf_planet'))
        errors.push(`implemented dwarf missing: ${id}`);
    }
    for (const id of plan.expansion.satellites.hosts)
      if (!dwarfs.has(id) && !bodies.some((body) => body.id === id && body.kind === 'planet'))
        errors.push(`satellite scope: invalid host ${id}`);
    for (const body of bodies.filter((entry) => entry.kind === 'planet'))
      if (!plan.expansion.satellites.hosts.includes(body.id))
        errors.push(`satellite scope: missing planet ${body.id}`);
    for (const id of dwarfs)
      if (!plan.expansion.satellites.hosts.includes(id)) errors.push(`satellite scope: missing dwarf ${id}`);
  }
  const urls = new Set(plan.sources.map((source) => source.url));
  for (const id of ids) if (!planned.has(id)) errors.push(`missing plan: ${id}`);
  for (const id of planned) if (!ids.has(id)) errors.push(`orphan plan: ${id}`);
  for (const body of bodies) {
    for (const entry of body.provenance) {
      if (!urls.has(entry.sourceUrl)) errors.push(`${body.id}: unregistered source ${entry.sourceUrl}`);
    }
  }
  for (const body of plan.bodies) {
    if (body.liveMaterial === 'mapped' && !surfaceMaps[body.id])
      errors.push(`${body.id}: mapped without map metadata`);
  }
  for (const candidate of plan.proposed) {
    if (candidate.dataFile && candidate.dataFile !== `docs/atlas/drafts/${candidate.id}.json`)
      errors.push(`${candidate.id}: draft path does not match ID`);
    if (ids.has(candidate.id)) errors.push(`proposal already active: ${candidate.id}`);
    if (!bodies.some((body) => body.id === candidate.parentId && body.kind === 'planet'))
      errors.push(`${candidate.id}: invalid parent`);
    if (!sources.has(candidate.sourceId)) errors.push(`${candidate.id}: unknown proposal source`);
  }
  return errors;
}

/** Expand the historical comma shorthand, but fail on an unrecognised field. */
export function todoFields(todo: string): string[] {
  const match = /^TODO\(data\): (.+?) — /u.exec(todo);
  if (!match?.[1]) throw new Error(`unrecognised TODO: ${todo}`);
  let prefix = '';
  return match[1].split(',').map((part) => {
    const field = part.trim();
    if (field.includes('.')) prefix = field.slice(0, field.lastIndexOf('.') + 1);
    return field.includes('.') || field === 'highlights' ? field : prefix + field;
  });
}

export const gapPolicies = {
  editorial: {
    package: 'P6',
    action: 'Написать краткие факты после сверки; ссылки на каждое утверждение, не копировать статью.',
    sources: [],
  },
  orbit: {
    package: 'P1-02 → P2',
    action:
      'Перепроверить нынешнюю таблицу JPL: угловые колонки уже есть; сверить набор/эпоху/плоскость целиком. Не превращать средние элементы в обещание точных эфемерид.',
    sources: ['moon-elements', 'planet-elements'],
  },
  count: {
    package: 'P1-02 → P6',
    action:
      'Подтверждённый count с датой и прямым источником, отдельно от выбранных featured. Если проверенного счёта нет — оставить null.',
    sources: ['moon-index'],
  },
  environment: {
    package: 'P1-02 → пакет тела',
    action:
      'Найти первичный источник именно для тела/поля; различать поверхность, атмосферный уровень, диапазон и эпоху. Не предполагать ноль/синхронность. Для Титана есть проверенная страница-кандидат.',
    sources: ['sun-facts', 'titan-facts'],
  },
  physical: {
    package: 'P1-02 → пакет тела',
    action:
      'Сверить определение радиуса/GM/массы/гравитации и неопределённости. Производные — только с формулой, G и provenance; null допустим при объяснённом отсутствии.',
    sources: ['planet-physical', 'moon-physical'],
  },
};

export function gapRoute(field: string): { policy: keyof typeof gapPolicies } {
  if (field === 'highlights') return { policy: 'editorial' };
  if (field === 'orbit' || field.startsWith('orbit.')) return { policy: 'orbit' };
  if (field === 'satellites' || field.startsWith('satellites.')) return { policy: 'count' };
  if (
    field.startsWith('environment.') ||
    field === 'physical.axialTiltDeg' ||
    field === 'physical.rotationPeriodHours'
  )
    return { policy: 'environment' };
  if (field.startsWith('physical.')) return { policy: 'physical' };
  throw new Error(`no gap policy for ${field}`);
}

function missingFields(body: CelestialBody): string[] {
  const fields: string[] = [];
  for (const group of ['physical', 'environment', 'orbit', 'satellites'] as const) {
    const value = body[group];
    // A null whole group (the Sun's orbit, a moon's satellites) is not a missing measurement.
    if (!value) {
      if (group === 'orbit' && body.kind !== 'star') fields.push('orbit');
      if (group === 'satellites' && body.kind === 'small_body') fields.push('satellites');
      continue;
    }
    for (const [key, leaf] of Object.entries(value)) if (leaf === null) fields.push(`${group}.${key}`);
  }
  if (body.highlights.length === 0) fields.push('highlights');
  return fields;
}

export function auditBody(body: CelestialBody) {
  const allFields = new Set([
    ...Object.keys(body.physical).map((key) => `physical.${key}`),
    ...Object.keys(body.environment).map((key) => `environment.${key}`),
    ...Object.keys(body.orbit ?? {}).map((key) => `orbit.${key}`),
    ...Object.keys(body.satellites ?? {}).map((key) => `satellites.${key}`),
    ...(body.orbit === null && body.kind !== 'star' ? ['orbit'] : []),
    ...(body.satellites === null && body.kind === 'small_body' ? ['satellites'] : []),
    'highlights',
  ]);
  const declared = body.todo.map((note, index) => {
    const fields = todoFields(note);
    for (const field of fields)
      if (!allFields.has(field)) throw new Error(`${body.id}: unknown TODO field ${field}`);
    return {
      id: `${body.id}/todo-${index + 1}`,
      note,
      fields,
      routes: fields.map((field) => ({ field, ...gapRoute(field) })),
    };
  });
  const covered = new Set(declared.flatMap((entry) => entry.fields));
  const missing = missingFields(body);
  return {
    id: body.id,
    declared,
    // Separate inventory: 168 TODO strings are not 168 atomic missing fields.
    missing: missing.map((field) => ({ field, declared: covered.has(field), ...gapRoute(field) })),
    declaredButPopulated: declared.flatMap((entry) =>
      entry.fields.filter((field) => !missing.includes(field)),
    ),
  };
}

export function renderAtlas(plan: AtlasPlan, bodies: CelestialBody[]) {
  const approved = plan.scopeDecision !== 'pending-owner';
  const expanded = plan.scopeDecision === 'solar-system-expansion-approved';
  const audits = plan.bodies.map((row) => auditBody(bodies.find((body) => body.id === row.id)!));
  const total = audits.reduce((n, body) => n + body.declared.length, 0);
  const nulls = audits.reduce((n, body) => n + body.missing.length, 0);
  const silent = audits.reduce((n, body) => n + body.missing.filter((gap) => !gap.declared).length, 0);
  const lines = [
    '# Готовность тел · P1',
    '',
    `Срез ${plan.reviewedAt}; автоматически из plan.json и каталога. Обновить: pnpm atlas:update; проверить: pnpm check:atlas.`,
    '',
    `**${bodies.length} тел; ${total} объявленных TODO; ${nulls} пустых полей/редакционных блоков, из них ${silent} не перечислены в старых TODO.** Это разные счётчики, не число научно несуществующих величин.`,
    '',
    `Состав: **${plan.scopeDecision}**. ${expanded ? 'Утверждён расширенный состав с полным каталогом подтверждённых спутников и постепенной детализацией; предел 30 тел /21 спутник отменён. Статусы новых компонентов приведены ниже; каталог не равен активации моделей.' : approved ? 'Владелец утвердил 30 тел /21 спутник; четыре добавления ещё не реализованы.' : 'Четыре предложения ниже не добавлены в приложение.'} Активных тел: ${bodies.length}. Записей field-provenance: ${bodies.reduce((n, body) => n + body.provenance.length, 0)}. Обзор источников не означает полную повторную сверку всех полей; даты старых записей не обновлены. Новые импорты проверены в пределах их отдельных отчётов.`,
    '',
    '## Матрица каждого активного тела',
    '',
    'Статусные ступени полного тела: не начато → источник проверен → реализовано → технически проверено → ждёт владельца → принято. Ни одно тело пока не принято целиком. Источники данных проверены на уровне назначения страниц, права — только для уже зарегистрированных файлов. P0 проверяет каркас, не будущие карты/эффекты и не все устройства.',
    '',
    '| Тело / пакет | Данные / источники | Карта / лицензия | Модель / эффекты | LOD / UX | Приёмка |',
    '|---|---|---|---|---|---|',
  ];
  for (const [index, row] of plan.bodies.entries()) {
    const body = bodies.find((candidate) => candidate.id === row.id)!;
    const audit = audits[index]!;
    const stored = surfaceMaps[row.id];
    const map =
      row.liveMaterial === 'mapped'
        ? 'Активна; права в asset-registry'
        : stored
          ? 'Сохранена, НЕ активна; права в asset-registry'
          : row.liveMaterial === 'procedural'
            ? 'Нет; процедурная модель раскрыта в карточке'
            : 'Не выбрана; права будущего файла открыты';
    const model =
      row.liveMaterial === 'placeholder'
        ? hasRingModel(row.id)
          ? 'Болванка; учебные кольца реализованы локально, финальная оптика открыта'
          : 'Болванка; эффекты не начаты'
        : row.liveMaterial === 'procedural' && row.id !== 'sun'
          ? hasRingModel(row.id)
            ? 'Процедурная модель P3; учебные кольца, финальная оптика открыта'
            : 'Процедурная модель P3; эффекты не финальны'
          : row.id === 'sun'
          ? 'Реализованы учебные фотосфера/корона/нити'
          : row.id === 'earth'
            ? 'Реализованы вода/облака/дымка; движение P5'
            : 'Реализована сфера с картой; без рельефа';
    lines.push(
      `| [${body.names.ru}](../../src/data/bodies/${body.id}.json) · ${row.package} | ${body.provenance.length} provenance; ${audit.declared.length} TODO / ${audit.missing.length} пустых; построчная сверка открыта | ${map} | ${model} | Каркас технически проверен; финальные LOD P3/P4/P7, UX P2/P6 | ${row.liveMaterial === 'placeholder' ? 'Не начато для финальной модели' : 'Ждёт владельца; не принято'} |`,
    );
  }
  lines.push(
    '',
    '## Дополнительные поля без старых TODO',
    '',
    'Это очередь решений, не 104 доказанные ошибки. Дата knownCountAsOf зависит от проверки самого count; температуры требуют определения слоя/условий, а полярный радиус не следует выдумывать для несферического тела.',
    '',
    '| Поле | Тел |',
    '|---|---|',
  );
  const silentFields = new Map<string, number>();
  for (const audit of audits)
    for (const gap of audit.missing) {
      if (!gap.declared) silentFields.set(gap.field, (silentFields.get(gap.field) ?? 0) + 1);
    }
  for (const [field, count] of [...silentFields.entries()].sort(([a], [b]) => a.localeCompare(b)))
    lines.push(`| ${field} | ${count} |`);
  lines.push('', '## По каждому телу: способ визуализации и ближайший пакет', '');
  for (const row of plan.bodies)
    lines.push(`- **${row.id} · ${row.package}:** ${row.visualPlan} Открыто: ${row.open}`);
  lines.push(
    '',
    '## Проверенные страницы источников',
    '',
    'Проверка страницы не является разрешением нового ассета, подтверждением каждого числа или обещанием полного покрытия. Названия миссий в плане выше — направления поиска, а не уже выбранные/проверенные файлы.',
    '',
  );
  for (const source of plan.sources)
    lines.push(
      `- **${source.id}**, просмотр ${source.reviewedAt}: [источник](${source.url}). ${source.scope}`,
    );
  lines.push(
    '',
    approved
      ? '## Утверждённый состав · подготовленные добавления ещё не реализованы'
      : '## Предложение состава · требуется ответ владельца',
    '',
    expanded
      ? 'Решение 2026-10-28 расширяет прежнюю выборку: [актуальный состав, пакеты и будущая очередь](scope-2026-10-28.md). Подготовленные записи ниже — только часть полного каталога; активированные перенесены в матрицу выше. Ни одна новая категория этим реестром не активируется в сцене.'
      : approved
        ? 'Первый выпуск: Солнце + 8 планет + 21 выбранный спутник — утверждено владельцем 2026-10-24. Активная сцена пока содержит17 спутников. Состав и матрица четырёх запланированных добавлений: [решение владельца](scope-2026-10-24.md). Карликовые планеты/малые тела — отдельное расширение.'
        : 'Текущее ядро: Солнце + 8 планет + 17 выбранных спутников. Рекомендация — 21 спутник; это всё ещё не все известные спутники. Карликовые планеты/малые тела — отдельное расширение.',
    '',
  );
  for (const candidate of plan.proposed) {
    const source = plan.sources.find((entry) => entry.id === candidate.sourceId)!;
    lines.push(
      `- ${candidate.name} (${candidate.id}), родитель ${candidate.parentId}: [основание отбора](${source.url}). ${approved ? (candidate.dataFile ? `Утверждён; [научная запись](../../${candidate.dataFile}) подготовлена отдельно от сцены. Модель/карта/эффекты/LOD/UX/приёмка не готовы.` : 'Утверждён; данные/модель/карта/эффекты/LOD/UX/приёмка ещё не готовы.') : 'Только предложение, модели/JSON ещё нет.'}`,
    );
  }
  if (plan.expansion) {
    lines.push(
      '',
      '## Расширение · утверждено, реализация открыта',
      '',
      `Карликовые планеты: ${plan.expansion.dwarfs.map((body) => `${body.name} (${body.id})`).join(', ')}.`,
      '',
      'Спутники: все подтверждённые у восьми планет и перечисленных карликовых планет; датированный снимок источника обязателен. Число объектов до сверки не зафиксировано. Детализация постепенная; запись каталога, условная геометрия и готовая научная модель — разные состояния.',
      '',
      '| Компонент | Статус | Пакет | Результат / ограничение |',
      '|---|---|---|---|',
    );
    for (const row of plan.expansion.components)
      lines.push(
        `| ${row.name} | ${row.state === 'planned' ? 'Запланирован; не реализован' : row.state === 'implemented-local' ? `Реализован локально; [отчёт](../../${row.implementation}); приёмка открыта` : 'На будущее; вне текущей реализации'} | ${row.package} | ${row.deliverable} |`,
      );
  }
  lines.push('', '## Доказательства и ограничения', '');
  for (const [name, path] of Object.entries(plan.evidence)) lines.push(`- ${name}: [файл](../../${path}).`);
  lines.push(
    '',
    'Полный поэлементный список старых TODO, дополнительных null и маршрутов исправления — [gaps.json](gaps.json). Отдельный check:assets проверяет файлы/SHA/регистрацию; check:data — схему/provenance. Здесь они не заменяются флажком «NASA». Все карты/эффекты требуют собственной проверки покрытия, диапазона, полюсов, света, загрузки/ошибок, памяти и личной приёмки. Реалистичность не разрешает выдавать реконструкцию за измерение.',
    '',
  );
  return {
    markdown: lines.join('\n'),
    gaps:
      JSON.stringify(
        {
          reviewedAt: plan.reviewedAt,
          totals: {
            bodies: bodies.length,
            declaredTodos: total,
            missingFields: nulls,
            undeclaredMissingFields: silent,
          },
          policies: gapPolicies,
          bodies: audits,
        },
        null,
        2,
      ) + '\n',
  };
}
