import type { CelestialBody } from '@data/schema/celestialBody';

export interface DailyFact {
  text: string;
  bodyId: string;
  bodyName: string;
  sourceUrl: string | null;
}

/** Every sourced reader fact (`highlights`), in a stable order. */
export function collectFacts(bodies: readonly CelestialBody[]): DailyFact[] {
  return [...bodies]
    .sort((a, b) => a.id.localeCompare(b.id))
    .flatMap((body) => {
      const source = body.provenance.find((p) => p.field === 'highlights');
      return (body.highlights ?? []).map((text) => ({
        text,
        bodyId: body.id,
        bodyName: body.names.ru,
        sourceUrl: source?.sourceUrl ?? null,
      }));
    });
}

/**
 * One fact per local calendar day. Consecutive days step through the list
 * with a stride coprime to its length, so neighbouring days show different
 * bodies instead of three facts about the same planet in a row.
 */
export function factOfDay(facts: readonly DailyFact[], date: Date): DailyFact | null {
  if (!facts.length) return null;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  let stride = 7;
  while (gcd(stride, facts.length) !== 1) stride++;
  return facts[(((day * stride) % facts.length) + facts.length) % facts.length]!;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
