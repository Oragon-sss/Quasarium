import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isPlaceholderBody, PROTOTYPE_IDS } from '@core/scale/CoordinateMapper';
import { validateCatalogue } from '@data/schema/celestialBody';
import {
  atlasPlanSchema,
  auditBody,
  gapRoute,
  renderAtlas,
  todoFields,
  validatePlan,
} from '../../../scripts/atlas-audit';

const plan = atlasPlanSchema.parse(JSON.parse(readFileSync('docs/atlas/plan.json', 'utf8')));
const catalogue = validateCatalogue(
  readdirSync('src/data/bodies')
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => JSON.parse(readFileSync(`src/data/bodies/${file}`, 'utf8')) as unknown),
);
const bodies = catalogue.bodies;

describe('body readiness registry', () => {
  it('covers the validated catalogue and actual continuous-scene material choice', () => {
    expect(catalogue.errors).toEqual([]);
    expect(validatePlan(plan, bodies)).toEqual([]);
    expect(plan.bodies.map((row) => row.id).sort()).toEqual([...PROTOTYPE_IDS].sort());
    for (const row of plan.bodies)
      expect(row.liveMaterial === 'placeholder', row.id).toBe(isPlaceholderBody(row.id));
  });

  it('rejects missing, duplicate and orphan rows', () => {
    const broken = structuredClone(plan);
    broken.bodies.shift();
    broken.bodies.push({ ...plan.bodies[1]!, id: 'invented' }, plan.bodies[1]!);
    const errors = validatePlan(broken, bodies);
    expect(errors).toContain('missing plan: sun');
    expect(errors).toContain('orphan plan: invented');
    expect(errors).toContain('plan: duplicate mercury');
  });

  it('rejects unregistered historical sources and invalid proposals', () => {
    const broken = structuredClone(plan);
    broken.sources = broken.sources.filter((source) => source.id !== 'moon-physical');
    broken.proposed[0] = { id: 'earth', name: 'not new', parentId: 'sun', sourceId: 'unknown' };
    const errors = validatePlan(broken, bodies);
    expect(errors.some((error) => error.includes('unregistered source'))).toBe(true);
    expect(errors).toContain('proposal already active: earth');
    expect(errors).toContain('earth: invalid parent');
    expect(errors).toContain('earth: unknown proposal source');
  });

  it('does not allow unsupported status/approval fields or mapped bodies without metadata', () => {
    expect(atlasPlanSchema.safeParse({ ...plan, scopeDecision: 'silence-means-approved' }).success).toBe(
      false,
    );
    const broken = structuredClone(plan);
    Object.assign(broken.bodies[1]!, { approval: 'accepted' });
    expect(atlasPlanSchema.safeParse(broken).success).toBe(false);
    broken.bodies[1]!.liveMaterial = 'mapped';
    expect(validatePlan(broken, bodies)).toContain('mercury: mapped without map metadata');
  });

  it('expands comma-shorthand and fails closed on unknown fields/policies', () => {
    expect(todoFields('TODO(data): physical.densityGCm3, surfaceGravityMs2 — check')).toEqual([
      'physical.densityGCm3',
      'physical.surfaceGravityMs2',
    ]);
    expect(() => todoFields('a new unclassified gap')).toThrow('unrecognised TODO');
    expect(() => gapRoute('unrecognised.field')).toThrow('no gap policy');
    const body = structuredClone(bodies[0]!);
    body.todo.push('TODO(data): physical.fake — no number');
    expect(() => auditBody(body)).toThrow('unknown TODO field');
  });

  it('inventories all 168 old TODOs separately from atomic nulls, without changing the input', () => {
    const before = JSON.stringify(bodies);
    const result = renderAtlas(plan, bodies);
    const audit = JSON.parse(result.gaps) as {
      totals: { declaredTodos: number; missingFields: number; undeclaredMissingFields: number };
      bodies: Array<ReturnType<typeof auditBody>>;
    };
    expect(audit.totals.declaredTodos).toBe(168);
    expect(audit.totals.missingFields).toBeGreaterThan(168);
    expect(audit.totals.undeclaredMissingFields).toBeGreaterThan(0);
    expect(audit.bodies.flatMap((body) => body.declared.map((gap) => gap.id))).toHaveLength(168);
    expect(
      audit.bodies.find((body) => body.id === 'sun')!.missing.some((gap) => gap.field.startsWith('orbit.')),
    ).toBe(false);
    expect(
      audit.bodies
        .find((body) => body.id === 'titan')!
        .missing.some((gap) => gap.field === 'environment.atmosphere'),
    ).toBe(true);
    expect(JSON.stringify(bodies)).toBe(before);
    expect(renderAtlas(plan, bodies)).toEqual(result);
  });

  it('keeps stored maps distinct from active materials and leaves every body unaccepted', () => {
    const result = renderAtlas(plan, bodies);
    const matrixRows = result.markdown.split('\n').filter((line) => line.startsWith('| ['));
    expect(matrixRows).toHaveLength(26);
    const jupiter = matrixRows.find((line) => line.includes('jupiter.json'))!;
    expect(jupiter).toContain('Сохранена, НЕ активна');
    expect(jupiter).toContain('Болванка');
    expect(matrixRows.filter((line) => line.includes('Ждёт владельца'))).toHaveLength(3);
    expect(result.markdown).toContain(plan.scopeDecision);
    expect(result.markdown).toContain('Ни одно тело пока не принято целиком');
  });

  it('requires evidence for owner approval and does not confuse it with implementation', () => {
    const approved = structuredClone(plan);
    approved.scopeDecision = 'expanded-21-approved';
    delete approved.evidence['scopeDecision'];
    expect(validatePlan(approved, bodies)).toContain('approved scope requires owner decision evidence');
    approved.evidence['scopeDecision'] = 'docs/atlas/scope-2026-10-24.md';
    const markdown = renderAtlas(approved, bodies).markdown;
    expect(markdown).toContain('Утверждённый состав');
    expect(markdown).toContain('четыре добавления ещё не реализованы');
    expect(markdown).not.toContain('требуется ответ владельца');
    const pending = structuredClone(plan);
    pending.scopeDecision = 'pending-owner';
    expect(renderAtlas(pending, bodies).markdown).toContain('требуется ответ владельца');
  });
});
