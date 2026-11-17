import { RETIRED_PATH } from './retired-bodies';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { atlasPlanSchema } from './atlas-audit';
import {
  buildSatelliteCatalogue,
  satelliteSourceManifestSchema,
  verifySatelliteSources,
  type SatelliteLink,
} from './satellite-catalogue';
import { validateCatalogue } from '../src/data/schema/celestialBody';

const root = 'data/raw-snapshots/satellites-2026-10-28';
const manifest = satelliteSourceManifestSchema.parse(
  JSON.parse(readFileSync(`${root}/manifest.json`, 'utf8')),
);
const seenFiles = new Set(manifest.sources.map((source) => source.file));
const files = verifySatelliteSources(
  manifest,
  Object.fromEntries(manifest.sources.map((source) => [source.file, readFileSync(`${root}/${source.file}`)])),
);
for (const file of readdirSync(root))
  if (!seenFiles.has(file) && file !== 'manifest.json' && file !== 'README.md')
    throw new Error(`unregistered source file ${file}`);

const active = validateCatalogue(
  readdirSync('src/data/bodies')
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(readFileSync(`src/data/bodies/${file}`, 'utf8')) as unknown),
);
if (active.errors.length) throw new Error(active.errors.join('\n'));
const plan = atlasPlanSchema.parse(JSON.parse(readFileSync('docs/atlas/plan.json', 'utf8')));
if (
  plan.scopeDecision !== 'solar-system-expansion-approved' ||
  plan.expansion?.satellites.coverage !== 'all-confirmed'
)
  throw new Error('full satellite catalogue requires approved expanded scope');
const prepared = plan.proposed.map((entry) => {
  if (!entry.dataFile) throw new Error(`prepared moon data path missing ${entry.id}`);
  return JSON.parse(readFileSync(entry.dataFile, 'utf8')) as unknown;
});
const linked = validateCatalogue([...active.bodies, ...prepared]);
if (linked.errors.length) throw new Error(linked.errors.join('\n'));
// Moons removed from the atlas (ADR-0008) keep their stable ids in the frozen
// identity catalogue, so the snapshot stays byte-identical.
const retiredMoons = (
  JSON.parse(readFileSync(RETIRED_PATH, 'utf8')) as {
    bodies: Array<{ id: string; kind: string; parentId: string; ru: string; en: string }>;
  }
).bodies.filter((body) => body.kind === 'moon');
const links: SatelliteLink[] = [
  ...linked.bodies
    .filter((body) => body.kind === 'moon')
    .map((body) => ({
      id: body.id,
      parentId: body.parentId!,
      name: body.names.en,
      aliases: [body.id, body.names.ru, body.names.en],
    })),
  ...retiredMoons.map((body) => ({
    id: body.id,
    parentId: body.parentId,
    name: body.en,
    aliases: [body.id, body.ru, body.en],
  })),
];
const result = buildSatelliteCatalogue(manifest, files, links);
if (
  result.catalogue.hosts
    .map((host) => host.id)
    .sort()
    .join(',') !== [...plan.expansion.satellites.hosts].sort().join(',')
)
  throw new Error('satellite catalogue hosts differ from approved scope');
const activeIds = new Set(active.bodies.map((body) => body.id));
const retiredIds = new Set(retiredMoons.map((body) => body.id));
const preparedIds = new Set(
  links.filter((link) => !activeIds.has(link.id) && !retiredIds.has(link.id)).map((link) => link.id),
);
const lines = [
  '# Полный реестр подтверждённых спутников · E1',
  '',
  `Срез источников: **${result.catalogue.asOf}**. **${result.catalogue.satellites.length} записей** у восьми планет и пяти выбранных карликовых планет. Датированный каталог принадлежности/идентификаторов, не полный набор физических параметров и не точная эфемерида.`,
  '',
  `Активная сцена: ${links.filter((link) => activeIds.has(link.id)).length} спутников; отдельно подготовленные научные записи: ${preparedIds.size}; удалены из атласа решением владельца 2026-11-17 (ADR-0008): ${retiredIds.size}, их записи остаются в этом реестре. У ${result.audit.unnamed} записей нет официального имени: временные обозначения сохраняются. Сам импорт не добавляет модели в сцену.`,
  '',
  'Каталог спутников в интерфейсе убран вместе с мелкими спутниками (ADR-0008, 2026-11-17); реестр остаётся источником датированных счётчиков спутников у планет.',
  '',
  'Обновить воспроизводимо: `pnpm satellites:update`; проверить raw SHA/схему/полноту/связи/генерацию: `pnpm check:satellites`. Команды работают офлайн с сохранёнными источниками; не скачивают и не публикуют данные.',
  '',
  '| Родитель | Подтверждено в снимке | Основание полноты |',
  '|---|---:|---|',
];
for (const host of result.catalogue.hosts)
  lines.push(`| ${host.id} | ${host.count} | ${host.completenessSourceIds.join(', ')} |`);
lines.push(
  '',
  '## Источники и ограничения',
  '',
  'JPL discovery содержит официально признанные IAU спутники планет и Плутона без Луны. Отдельная JPL API содержит и неподтверждённые объекты: принимаются только выбранные родители и confirmed=Y. Пять спутников Плутона сверены по номеру/имени в обоих источниках и не удвоены. Нули Меркурия/Венеры/Цереры и Луна подтверждены явными утверждениями NASA. Полнота означает покрытие этих сохранённых реестров на дату среза; новые объявления могут опережать их обновление.',
  '',
  'Ссылки в reference — библиографические указатели провайдера; каждая исходная статья/циркуляр не объявлены прочитанными. Сырой API содержит физические/орбитальные поля: этим импортом они не нормализованы, их единицы/рамки ещё требуют отдельной сверки. Наличие записи не доказывает пригодность орбиты/карты для сцены.',
  '',
  'ID известных21 записей сохранены. Новые ID опираются на родителя и IAU номер/временное обозначение; старые обозначения сохраняются как aliases. При будущем обновлении нужно передать предыдущий снимок в assignSatelliteIdentities и проверить явный diff добавлений/удалений/переименований. Имя само по себе не доказывает идентичность. Луна — особая единственная запись Earth/Moon из NASA.',
  '',
);
for (const source of manifest.sources)
  lines.push(
    `- ${source.id}: [источник](${source.url}), ${source.retrievedAt}; raw \`${root}/${source.file}\`, SHA-256 в manifest.json.`,
  );
lines.push(
  '',
  '## Каждая запись',
  '',
  '| ID | Родитель | Имя / временные обозначения | Связанная запись |',
  '|---|---|---|---|',
);
for (const entry of result.catalogue.satellites) {
  const name = [entry.iauName, ...entry.designations].filter(Boolean).join('; ');
  const status = activeIds.has(entry.id)
    ? `[активная](../../../src/data/bodies/${entry.id}.json)`
    : retiredIds.has(entry.id)
      ? 'удалён из атласа (ADR-0008)'
      : preparedIds.has(entry.id)
        ? `[научная заготовка](../drafts/${entry.id}.json)`
        : 'Только каталог; модель/числовые данные не подготовлены';
  lines.push(`| ${entry.id} | ${entry.parentId} | ${name} | ${status} |`);
}
lines.push(
  '',
  'Полный машиночитаемый [снимок](../../../data/catalogues/satellites-2026-10-28.json), [сырьё и контракт обновления](../../../data/raw-snapshots/satellites-2026-10-28/README.md). P1-02B-2: счётчики шести планет согласованы со срезом2026-10-28; [отчёт](../../reports/codex/p1-02b-counts/report.md). Меркурий/Венера сохраняют прежние источники и даты нулевого счёта; даты редактирования не подменяют дату переписи.',
  '',
);
const documents = [
  ['data/catalogues/satellites-2026-10-28.json', JSON.stringify(result.catalogue, null, 2) + '\n'],
  ['docs/atlas/satellites/audit.json', JSON.stringify(result.audit, null, 2) + '\n'],
  ['docs/atlas/satellites/README.md', lines.join('\n')],
];
for (const [file, content] of documents as [string, string][]) {
  if (process.argv.includes('--write')) writeFileSync(file, content, 'utf8');
  else if (!existsSync(file) || readFileSync(file, 'utf8').replace(/\r\n/gu, '\n') !== content)
    throw new Error(`${file} is stale; run pnpm satellites:update and review`);
}
console.log(
  `satellite-check: ${result.catalogue.satellites.length} confirmed; ${links.length} linked records; ${result.audit.plutoCrossChecks} cross-source matches; active scene unchanged`,
);
