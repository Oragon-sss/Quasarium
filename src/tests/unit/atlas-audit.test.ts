import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROTOTYPE_IDS } from '@core/scale/CoordinateMapper';
import { hasActiveMap } from '@visual/bodies/surfaceStyles';
import { validateCatalogue } from '@data/schema/celestialBody';
import { LEGACY_ORBIT_IDS, LEGACY_ORBIT_ROOT } from '../../../scripts/legacy-moon-orbits';
import { PARENT_COUNTS, PARENT_COUNT_ROOT } from '../../../scripts/parent-moon-counts';
import {
  atlasPlanSchema,
  auditBody,
  gapRoute,
  renderAtlas,
  todoFields,
  validatePlan,
} from '../../../scripts/atlas-audit';
import { LATER_LAYER_IDS } from '../../../scripts/later-layers';

/** Exact records before the P1-03 fact sheet/highlights layers (historical TODO inventory). */
const P1_03_BEFORE = 'data/raw-snapshots/p1-03-before-2026-11-17';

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
      expect(row.liveMaterial, row.id).toBe(hasActiveMap(row.id) ? 'mapped' : 'procedural');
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
    const venus = broken.bodies.find((row) => row.id === 'venus')!;
    venus.liveMaterial = 'mapped';
    expect(validatePlan(broken, bodies)).toContain('venus: mapped without map metadata');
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
    const historical = audit.bodies
      .filter((row) => {
        const body = bodies.find((body) => body.id === row.id)!;
        return (
          body.kind !== 'dwarf_planet' &&
          body.kind !== 'small_body' &&
          !body.id.startsWith('uranus-') &&
          !body.id.startsWith('jupiter-') &&
          !body.id.startsWith('saturn-') &&
          !(body.parentId === 'neptune' && body.id !== 'triton') &&
          !['mimas', 'tethys', 'hyperion', 'umbriel'].includes(body.id) &&
          !['ceres', 'pluto', 'eris', 'haumea', 'makemake'].includes(body.parentId ?? '')
        );
      })
      .map((row) =>
        row.id === 'triton'
          ? auditBody(
              JSON.parse(
                readFileSync('data/raw-snapshots/e5c2-neptune-2026-11-12/triton-before.json', 'utf8'),
              ),
            )
          : Object.hasOwn(PARENT_COUNTS, row.id)
            ? auditBody(JSON.parse(readFileSync(`${PARENT_COUNT_ROOT}/${row.id}-before.json`, 'utf8')))
            : LEGACY_ORBIT_IDS.some((id) => id === row.id)
              ? auditBody(JSON.parse(readFileSync(`${LEGACY_ORBIT_ROOT}/${row.id}-before.json`, 'utf8')))
              : LATER_LAYER_IDS.includes(row.id)
                ? auditBody(JSON.parse(readFileSync(`${P1_03_BEFORE}/${row.id}-before.json`, 'utf8')))
                : row,
      );
    expect(historical.flatMap((row) => row.declared)).toHaveLength(168);
    // ADR-0008 removed 445 bodies with their own TODOs; the 168 historical ones are still inventoried.
    expect(audit.totals.declaredTodos).toBeGreaterThan(0);
    expect(audit.totals.missingFields).toBeGreaterThan(0);
    expect(audit.totals.undeclaredMissingFields).toBeGreaterThan(0);
    expect(historical.flatMap((body) => body.declared.map((gap) => gap.id))).toHaveLength(168);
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
    expect(matrixRows).toHaveLength(bodies.length);
    const titan = matrixRows.find((line) => line.includes('/titan.json'))!;
    expect(titan).toContain('Сохранена, НЕ активна');
    expect(titan).toContain('Процедурная модель');
    expect(matrixRows.find((line) => line.includes('/jupiter.json'))).toContain('Активна');
    expect(matrixRows.filter((line) => line.includes('Ждёт владельца'))).toHaveLength(bodies.length);
    expect(result.markdown).toContain(plan.scopeDecision);
    expect(result.markdown).toContain('Ни одно тело пока не принято целиком');
  });

  it('requires evidence for owner approval and does not confuse it with implementation', () => {
    const approved = structuredClone(plan);
    approved.scopeDecision = 'expanded-21-approved';
    delete approved.expansion;
    delete approved.evidence['scopeDecision'];
    expect(validatePlan(approved, bodies)).toContain('approved scope requires owner decision evidence');
    approved.evidence['scopeDecision'] = 'docs/atlas/scope-2026-10-24.md';
    const markdown = renderAtlas(approved, bodies).markdown;
    expect(markdown).toContain('Утверждённый состав');
    expect(markdown).toContain('четыре добавления ещё не реализованы');
    expect(markdown).not.toContain('требуется ответ владельца');
    const pending = structuredClone(plan);
    pending.scopeDecision = 'pending-owner';
    delete pending.expansion;
    expect(renderAtlas(pending, bodies).markdown).toContain('требуется ответ владельца');
  });

  it('keeps the new full-catalogue scope separate from active bodies and prepared drafts', () => {
    expect(plan.scopeDecision).toBe('solar-system-expansion-approved');
    expect(plan.expansion!.satellites.coverage).toBe('all-confirmed');
    expect(plan.expansion!.satellites.detailing).toBe('staged');
    expect(plan.expansion!.dwarfs.map((row) => row.id).sort()).toEqual(
      ['ceres', 'pluto', 'eris', 'haumea', 'makemake'].sort(),
    );
    expect(plan.proposed).toHaveLength(0);
    expect(bodies).toHaveLength(41);
    const markdown = renderAtlas(plan, bodies).markdown;
    expect(markdown).toContain('предел 30 тел /21 спутник отменён');
    expect(markdown).toContain('Число объектов до сверки не зафиксировано');
    expect(markdown).not.toContain('Владелец утвердил 30 тел /21 спутник');
    expect(markdown).not.toContain('Карликовые планеты/малые тела — отдельное расширение');
    expect(
      plan
        .expansion!.components.filter((row) => row.state !== 'deferred')
        .map((row) => row.id)
        .sort(),
    ).toEqual(
      [
        'main-belt',
        'dwarf-planets',
        'confirmed-moons',
        'trojans',
        'near-earth',
        'centaurs',
        'jupiter-rings',
        'neptune-rings',
      ].sort(),
    );
    expect(
      plan
        .expansion!.components.filter((row) => row.state === 'deferred')
        .map((row) => row.id)
        .sort(),
    ).toEqual(['kuiper-belt', 'scattered-disk', 'comets', 'heliosphere', 'dust', 'oort-cloud'].sort());
  });

  it('rejects missing expansion, contradictory approval, duplicate groups and incomplete hosts', () => {
    const missing = structuredClone(plan);
    delete missing.expansion;
    expect(validatePlan(missing, bodies)).toContain('expanded Solar System requires explicit scope');
    const broken = structuredClone(plan);
    broken.scopeDecision = 'pending-owner';
    broken.expansion!.components.push(broken.expansion!.components[0]!);
    broken.expansion!.satellites.hosts = ['sun'];
    const errors = validatePlan(broken, bodies);
    expect(errors).toContain('expansion requires matching owner decision');
    expect(errors).toContain('components: duplicate main-belt');
    delete broken.expansion!.components[0]!.implementation;
    expect(validatePlan(broken, bodies)).toContain('component implementation requires evidence: main-belt');
    expect(errors).toContain('satellite scope: invalid host sun');
    expect(errors).toContain('satellite scope: missing planet mercury');
    expect(errors).toContain('satellite scope: missing dwarf pluto');
    const unsupported = structuredClone(plan);
    Object.assign(unsupported.expansion!.components[0]!, { state: 'implemented' });
    expect(atlasPlanSchema.safeParse(unsupported).success).toBe(false);
  });
});
