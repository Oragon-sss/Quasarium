import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { validateCatalogue } from '../src/data/schema/celestialBody';
import { atlasPlanSchema, auditBody } from './atlas-audit';
import { buildMoonDrafts, validateDrafts } from './moon-drafts';

const root = 'docs/atlas/drafts';
const drafts = buildMoonDrafts(JSON.parse(readFileSync(`${root}/source-2026-10-25.json`, 'utf8')));
const plan = atlasPlanSchema.parse(JSON.parse(readFileSync('docs/atlas/plan.json', 'utf8')));
const active = validateCatalogue(
  readdirSync('src/data/bodies')
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(readFileSync(`src/data/bodies/${file}`, 'utf8')) as unknown),
);
const errors = [
  ...active.errors,
  ...validateDrafts(
    active.bodies.filter((body) => !drafts.some((draft) => draft.id === body.id)),
    drafts,
    drafts.map(({ id, parentId }) => ({ id, parentId: parentId! })),
  ),
];
if (plan.scopeDecision === 'pending-owner') errors.push('drafts require approved scope');
const expected = new Set([
  'source-2026-10-25.json',
  'audit.json',
  ...drafts.map((body) => `${body.id}.json`),
]);
for (const file of readdirSync(root).filter((file) => file.endsWith('.json')))
  if (!expected.has(file)) errors.push(`orphan draft file: ${file}`);
if (errors.length > 0) throw new Error(errors.join('\n'));
const documents: Array<{ path: string; data: unknown }> = drafts.map((body) => ({
  path: `${root}/${body.id}.json`,
  data: body,
}));
documents.push({
  path: `${root}/audit.json`,
  data: { state: 'prepared-not-active', bodies: drafts.map(auditBody) },
});
for (const document of documents) {
  const content = JSON.stringify(document.data, null, 2) + '\n';
  if (process.argv.includes('--write')) writeFileSync(document.path, content, 'utf8');
  else if (
    !existsSync(document.path) ||
    readFileSync(document.path, 'utf8').replace(/\r\n/gu, '\n') !== content
  )
    throw new Error(`${document.path} is stale; run pnpm drafts:update and review`);
}
console.log(
  `moon-draft-check: ${drafts.length} historical drafts; ${active.bodies.length} active; no scene mutation`,
);
