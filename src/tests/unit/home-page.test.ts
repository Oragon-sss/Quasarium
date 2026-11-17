import { describe, expect, it } from 'vitest';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { applyRoute, currentRoute, useEngineStore } from '@core/engine/engineStore';
import { collectFacts, factOfDay } from '@app/home/factOfDay';
import { isHomePath } from '@app/routes/navigation';

describe('home page fact of the day', () => {
  const facts = collectFacts(objectRegistry.all);

  it('uses only sourced reader facts already shipped in the body cards', () => {
    expect(facts.length).toBeGreaterThan(20);
    for (const fact of facts) {
      const body = objectRegistry.require(fact.bodyId).body;
      expect(body.highlights).toContain(fact.text);
      expect(fact.sourceUrl).toMatch(/^https:\/\/science\.nasa\.gov\//);
    }
  });

  it('is stable within a day and changes body from one day to the next', () => {
    const morning = factOfDay(facts, new Date(2026, 10, 17, 8));
    const evening = factOfDay(facts, new Date(2026, 10, 17, 23));
    expect(evening).toEqual(morning);
    const week = Array.from({ length: 7 }, (_, i) => factOfDay(facts, new Date(2026, 10, 17 + i))!);
    for (let i = 1; i < week.length; i++) expect(week[i]!.bodyId).not.toBe(week[i - 1]!.bodyId);
    expect(factOfDay([], new Date())).toBeNull();
  });
});

describe('fact links', () => {
  it('every fact points at a real atlas address, the Sun included', () => {
    for (const fact of collectFacts(objectRegistry.all)) {
      const path = objectRegistry.require(fact.bodyId).path.join('/') || fact.bodyId;
      expect(`/${path}`).toMatch(/^\/[a-z0-9-]+(\/[a-z0-9-]+)?$/);
    }
  });
});

describe('site routes', () => {
  it('keeps / for the home page and /atlas for the atlas overview', () => {
    expect(isHomePath('/')).toBe(true);
    expect(isHomePath('/atlas')).toBe(false);
    useEngineStore.getState().setContinuousPrototype(true);
    applyRoute('/atlas');
    expect(currentRoute()).toBe('/atlas');
    applyRoute('/atlas/jupiter/europa');
    expect(useEngineStore.getState().focusedId).toBe('europa');
    expect(currentRoute()).toBe('/jupiter/europa');
    applyRoute('/atlas');
    expect(useEngineStore.getState().focusedId).toBeNull();
  });
});
