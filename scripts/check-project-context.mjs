import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
const manifest = JSON.parse(readFileSync('PROJECT-CONTEXT/DOCUMENT-MANIFEST.json', 'utf8')),
  errors = [];
const seen = new Set();
for (const r of manifest.documents) {
  if (seen.has(r.target)) errors.push('duplicate ' + r.target);
  seen.add(r.target);
  if (!r.target.startsWith('PROJECT-CONTEXT/')) {
    errors.push('outside package ' + r.target);
    continue;
  }
  if (!existsSync(r.target)) {
    errors.push('missing ' + r.target);
    continue;
  }
  const b = readFileSync(r.target);
  if (createHash('sha256').update(b).digest('hex') !== r.sha256) errors.push('SHA ' + r.target);
}
const authored = [
  'START-HERE.md',
  'PROJECT-HANDBOOK.md',
  'PROJECT-CONTEXT/README.md',
  'PROJECT-CONTEXT/NEXT-STEPS.md',
  'PROJECT-CONTEXT/OPERATIONS.md',
  'PROJECT-CONTEXT/MEDIA-INDEX.md',
  'PROJECT-CONTEXT/DOCUMENT-INDEX.md',
];
for (const file of authored) {
  if (!existsSync(file)) {
    errors.push('missing ' + file);
    continue;
  }
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/\]\(([^)]+)\)/g)) {
    let target = m[1].replace(/^<|>$/g, '').split('#')[0];
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    target = decodeURIComponent(target);
    if (!existsSync(resolve(dirname(file), target))) errors.push('broken link ' + file + ' -> ' + target);
  }
}
const memory = 'PROJECT-CONTEXT/memory/manifest.json';
if (!existsSync(memory)) errors.push('missing migrated memory manifest');
else {
  const m = JSON.parse(readFileSync(memory, 'utf8'));
  for (const r of m.fragments) {
    if (
      !existsSync(r.target) ||
      createHash('sha256').update(readFileSync(r.target)).digest('hex') !== r.sha256
    )
      errors.push('memory fragment ' + r.target);
  }
}
const bad = [];
const walk = (p) => {
  for (const n of readdirSync(p)) {
    const f = p + '/' + n;
    if (statSync(f).isDirectory()) walk(f);
    else if (n === 'AGENTS.md' || n === 'CLAUDE.md') bad.push(f);
  }
};
walk('PROJECT-CONTEXT/archive');
if (bad.length) errors.push('active instruction filename in archive ' + bad.join(','));
if (errors.length) throw Error(errors.join('\n'));
console.log(
  `project-context: ${manifest.documents.length} document/evidence hashes, authored links and migrated-memory hashes PASS; archive is historical, not live status`,
);
