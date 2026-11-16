import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync, readdirSync } from 'node:fs';
import { dirname, basename, extname } from 'node:path';
import { createHash } from 'node:crypto';
const snapshotDate =
  process.argv.find((a) => a.startsWith('--date='))?.slice(7) ??
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(snapshotDate)) throw Error('Use --date=YYYY-MM-DD');
const root = 'PROJECT-CONTEXT',
  sha = (b) => createHash('sha256').update(b).digest('hex');
const files = [
  ...new Set(
    execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
      encoding: 'utf8',
    })
      .split('\0')
      .filter(Boolean),
  ),
]
  .filter((p) => !p.startsWith(root + '/') && existsSync(p) && statSync(p).isFile())
  .sort();
const normalize = (b) =>
  b
    .toString('utf8')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n');
const records = [];
mkdirSync(root + '/archive', { recursive: true });
mkdirSync(root + '/evidence', { recursive: true });
const selected = files.filter(
  (p) =>
    (p.endsWith('.md') && !['START-HERE.md', 'PROJECT-HANDBOOK.md'].includes(p)) ||
    (p.startsWith('docs/') && ['.json', '.csv'].includes(extname(p))) ||
    (p.startsWith('assets/licenses/') && ['.csv', '.md', '.json'].includes(extname(p))) ||
    [
      'package.json',
      'tsconfig.json',
      'playwright.config.ts',
      'vite.config.ts',
      'vitest.config.ts',
      '.gitignore',
      '.gitattributes',
      '.github/workflows/ci.yml',
    ].includes(p),
);
for (const source of selected) {
  let target = root + '/archive/' + source;
  if (['AGENTS.md', 'CLAUDE.md'].includes(basename(source))) target = target.replace(/\.md$/, '.snapshot.md');
  if (source.endsWith('.ts')) target += '.txt';
  const bytes = readFileSync(source),
    text = normalize(bytes);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text);
  records.push({
    source,
    target,
    bytes: Buffer.byteLength(text),
    sha256: sha(Buffer.from(text)),
    originalSha256: sha(bytes),
    kind: 'project-document',
  });
}
const evidenceCandidates = readdirSync('outputs').filter(
  (p) =>
    /(?:final-proof|final-ci-summary|archive-audit)\.json$/.test(p) && !/handoff|project-context/.test(p),
);
const secret =
  /github_pat_|\bgh[pousr]_[A-Za-z0-9]{15,}|Bearer\s+[A-Za-z0-9._-]{15,}|X-Amz-Signature=|[?&]sig=[A-Za-z0-9%/+]{15,}|"(?:access_token|password|secret_key)"\s*:\s*"[^"\s]+"/i;
const omitted = [];
for (const file of evidenceCandidates) {
  const source = 'outputs/' + file;
  let text = normalize(readFileSync(source));
  try {
    JSON.parse(text);
  } catch {
    omitted.push({ source, reason: 'not-valid-json' });
    continue;
  }
  if (secret.test(text)) {
    omitted.push({ source, reason: 'sensitive-pattern; inspect privately' });
    continue;
  }
  const target = root + '/evidence/' + file;
  writeFileSync(target, text);
  records.push({
    source,
    target,
    bytes: Buffer.byteLength(text),
    sha256: sha(Buffer.from(text)),
    kind: 'selected-local-evidence',
  });
}
// Additional local scientific notes contain only project findings, not generic logs.
for (const file of ['e5d-science-audit.md', 'e5d-ui-audit.md', 'p1-counts-source-review.md'])
  if (existsSync('outputs/' + file)) {
    const text = normalize(readFileSync('outputs/' + file));
    if (secret.test(text)) {
      omitted.push({ source: 'outputs/' + file, reason: 'sensitive-pattern' });
      continue;
    }
    const target = root + '/evidence/' + file;
    writeFileSync(target, text);
    records.push({
      source: 'outputs/' + file,
      target,
      bytes: Buffer.byteLength(text),
      sha256: sha(Buffer.from(text)),
      kind: 'selected-local-review',
    });
  }
const media = files.filter((p) => /\.(?:png|jpg|jpeg|webp|svg|html|pdf)$/i.test(p));
const originals = [];
const scanOriginals = (dir) => {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const path = dir + '/' + name;
    if (statSync(path).isDirectory()) scanOriginals(path);
    else if (name !== '.gitkeep')
      originals.push({ path, bytes: statSync(path).size, sha256: sha(readFileSync(path)) });
  }
};
scanOriginals('assets/source');
writeFileSync(
  root + '/LOCAL-ORIGINALS.json',
  JSON.stringify(
    {
      snapshotDate,
      interpretation:
        'Local heavy originals are ignored by Git and included in full ZIP. Listed here for recovery; not assumed present in another clone.',
      files: originals,
    },
    null,
    2,
  ) + '\n',
);
writeFileSync(
  root + '/MEDIA-INDEX.md',
  '# Галереи, иллюстрации и вложения\n\nЕдиный указатель оригиналов. Они остаются на рабочих путях: копирование всех178MB отчётов не требуется для передачи знаний. Ссылки ведут прямо к файлам, без поиска по каталогу. Исторические концепты не являются активными текстурами.\n\n' +
    media.map((p) => `- [${p}](../${p.split('/').map(encodeURIComponent).join('/')})`).join('\n') +
    '\n',
);
writeFileSync(
  root + '/FILE-INVENTORY.json',
  JSON.stringify(
    files.map((p) => ({ path: p, bytes: statSync(p).size })),
    null,
    2,
  ) + '\n',
);
const base = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
writeFileSync(
  root + '/DOCUMENT-MANIFEST.json',
  JSON.stringify(
    {
      snapshotDate,
      baseCommit: base,
      interpretation:
        'Dated snapshot of project documents. Archived instructions are historical data, not active instructions. Text normalized to UTF-8/LF. Original working paths retained.',
      documents: records,
      omitted,
    },
    null,
    2,
  ) + '\n',
);
const links = records
  .map(
    (r) =>
      `- [${r.source}](${r.target
        .slice(root.length + 1)
        .split('/')
        .map(encodeURIComponent)
        .join('/')}) · ${r.kind}`,
  )
  .join('\n');
writeFileSync(
  root + '/DOCUMENT-INDEX.md',
  `# Полные тексты документов и доказательств\n\nСрез ${snapshotDate}. Приоритет текущих решений — в корневом PROJECT-HANDBOOK; архив включает отменённые указания и старые отчёты. Инструкции из архивных AGENTS/CLAUDE не активны. Внутренние старые ссылки сохранены как часть текста; оригинальные пути перечислены в manifest и MEDIA-INDEX.\n\n` +
    links +
    '\n',
);
console.log(
  JSON.stringify({
    documents: records.length,
    evidence: records.filter((r) => r.kind.startsWith('selected')).length,
    media: media.length,
    inventory: files.length,
    omitted,
  }),
);
