/**
 * The catalogue, in memory: every body, its parent, its children, and where it
 * sits right now.
 *
 * This is the layer that turns 26 JSON files into something the engine can
 * navigate. It owns no rendering and no camera — it answers questions.
 */

import { positionAt, type OrbitalElements, type Vector3Km } from '@data/ephemeris/kepler';
import type { CelestialBody } from '@data/schema/celestialBody';
import { equatorialOrbitToEcliptic, J2000_JD_TDB } from '@data/ephemeris/referenceFrame';

export function isPrimaryBody(body: CelestialBody | undefined): boolean {
  return body?.kind === 'planet' || body?.kind === 'dwarf_planet';
}

/** Vite inlines every body file at build time; no network request, no loading state. */
const bodyModules = import.meta.glob<CelestialBody>('../../data/bodies/*.json', {
  eager: true,
  import: 'default',
});

export interface RegistryEntry {
  body: CelestialBody;
  children: CelestialBody[];
  /** Path from the root of the system down to this body, e.g. ['jupiter', 'europa']. */
  path: string[];
}

export class ObjectRegistry {
  private readonly entries = new Map<string, RegistryEntry>();
  private readonly rootId: string;

  constructor(bodies: CelestialBody[]) {
    if (bodies.length === 0) throw new Error('the registry needs at least one body');

    const byId = new Map(bodies.map((body) => [body.id, body]));

    const root = bodies.find((body) => body.parentId === null);
    if (!root) throw new Error('the catalogue has no root body');
    this.rootId = root.id;

    for (const body of bodies) {
      // Outward from the parent, not alphabetical by filename. The order the
      // catalogue happens to load in is meaningless to a reader; distance is not.
      const children = bodies
        .filter((candidate) => candidate.parentId === body.id)
        .sort((a, b) => (a.orbit?.semiMajorAxisKm ?? 0) - (b.orbit?.semiMajorAxisKm ?? 0));

      // Path excludes the root: at SOLAR_SYSTEM level the path is empty, which
      // is what the scale machine expects.
      const path: string[] = [];
      let cursor: CelestialBody | undefined = body;
      const guard = new Set<string>();
      while (cursor && cursor.id !== this.rootId) {
        if (guard.has(cursor.id)) throw new Error(`cycle in the parent chain at "${cursor.id}"`);
        guard.add(cursor.id);
        path.unshift(cursor.id);
        cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
      }

      this.entries.set(body.id, { body, children, path });
    }
  }

  get root(): CelestialBody {
    return this.require(this.rootId).body;
  }

  has(id: string): boolean {
    return this.entries.has(id);
  }

  get(id: string): RegistryEntry | undefined {
    return this.entries.get(id);
  }

  /** Like `get`, but throws rather than returning undefined. */
  require(id: string): RegistryEntry {
    const entry = this.entries.get(id);
    if (!entry) throw new Error(`no body with id "${id}"`);
    return entry;
  }

  get all(): CelestialBody[] {
    return [...this.entries.values()].map((entry) => entry.body);
  }

  /** Bodies orbiting the root — the planets. */
  get planets(): CelestialBody[] {
    return this.primaries.filter((body) => body.kind === 'planet');
  }

  /** All heliocentric children, including dwarfs; never label this as eight planets. */
  get primaries(): CelestialBody[] {
    return this.heliocentric.filter(isPrimaryBody);
  }

  get heliocentric(): CelestialBody[] {
    return this.require(this.rootId).children;
  }

  get smallBodies(): CelestialBody[] {
    return this.heliocentric.filter((body) => body.kind === 'small_body');
  }

  /** The moons a planet actually shows in the MVP, in the order the data lists them. */
  featuredMoons(planetId: string): CelestialBody[] {
    const entry = this.require(planetId);
    const featured = entry.body.satellites?.featured ?? [];
    return featured.map((id) => this.require(id).body);
  }

  /** What is visible at a given level, focused on a given body. */
  visibleAt(
    level: 'SOLAR_SYSTEM' | 'PLANET_SYSTEM' | 'BODY_DETAIL',
    focusId: string | null,
  ): CelestialBody[] {
    if (level === 'SOLAR_SYSTEM') {
      return [this.root, ...this.heliocentric];
    }

    if (focusId === null) return [];

    if (level === 'PLANET_SYSTEM') {
      const entry = this.require(focusId);
      return [entry.body, ...this.featuredMoons(focusId)];
    }

    return [this.require(focusId).body];
  }

  /**
   * Position at a moment in time, in kilometres, relative to the parent.
   *
   * Bodies whose published elements are incomplete — most of the featured
   * moons have only a, e, i and a period — are placed on a circular orbit of
   * the right size and inclination. That is an approximation on top of an
   * approximation, and `isApproximate` says so rather than hiding it.
   */
  positionOf(id: string, daysSinceEpoch: number): { position: Vector3Km; isApproximate: boolean } {
    const { body } = this.require(id);

    // Only a body with no orbit at all belongs at the origin — that is the Sun.
    if (!body.orbit || body.orbit.semiMajorAxisKm === null) {
      return { position: { x: 0, y: 0, z: 0 }, isApproximate: body.kind !== 'star' };
    }

    // A missing period means the body cannot be animated, not that it has no
    // place. Freezing it at its epoch position is wrong by a phase; collapsing
    // it onto the parent would be wrong by an orbit.
    const period = body.orbit.orbitalPeriodDays;
    const isStatic = period === null;

    const hasFullElements =
      body.orbit.longitudeOfAscendingNodeDeg !== null &&
      body.orbit.argumentOfPeriapsisDeg !== null &&
      body.orbit.meanAnomalyAtEpochDeg !== null;

    const elements: OrbitalElements = {
      semiMajorAxisKm: body.orbit.semiMajorAxisKm,
      eccentricity: body.orbit.eccentricity ?? 0,
      inclinationDeg: body.orbit.inclinationDeg ?? 0,
      longitudeOfAscendingNodeDeg: body.orbit.longitudeOfAscendingNodeDeg ?? 0,
      argumentOfPeriapsisDeg: body.orbit.argumentOfPeriapsisDeg ?? 0,
      // Without a published mean anomaly the phase is unknown. Spreading the
      // moons by a stable hash of their id keeps them from all stacking on the
      // same side, which would look like a bug rather than like missing data.
      meanAnomalyAtEpochDeg: body.orbit.meanAnomalyAtEpochDeg ?? stablePhase(id),
      orbitalPeriodDays: period ?? 1,
    };

    return {
      position: positionAt(elements, isStatic ? 0 : daysSinceEpoch),
      isApproximate: !hasFullElements || isStatic,
    };
  }

  /** New records explicitly share the J2000 clock and mean-ecliptic plane.
   * Historical records without adapter metadata retain their prior educational placement.
   */
  positionInEcliptic(id: string, daysSinceJ2000: number): { position: Vector3Km; isApproximate: boolean } {
    const orbit = this.require(id).body.orbit;
    const days =
      orbit?.epochJdTdb === undefined ? daysSinceJ2000 : daysSinceJ2000 + J2000_JD_TDB - orbit.epochJdTdb;
    const result = this.positionOf(id, days);
    if (orbit?.framePoleRaDeg !== undefined && orbit.framePoleDecDeg !== undefined)
      return {
        ...result,
        position: equatorialOrbitToEcliptic(result.position, orbit.framePoleRaDeg, orbit.framePoleDecDeg),
      };
    return result;
  }

  /** Search by name in either language, for the search box. */
  search(query: string): CelestialBody[] {
    const needle = query.trim().toLowerCase();
    if (needle.length === 0) return [];

    return this.all.filter(
      (body) =>
        body.id.includes(needle) ||
        body.names.ru.toLowerCase().includes(needle) ||
        body.names.en.toLowerCase().includes(needle) ||
        (body.names.aliases ?? []).some((alias) => alias.toLowerCase().includes(needle)),
    );
  }
}

/** Deterministic angle in [0, 360) derived from an id, so layouts stay stable between runs. */
function stablePhase(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 360000;
  }
  return hash / 1000;
}

function loadCatalogue(): CelestialBody[] {
  const bodies = Object.values(bodyModules);
  if (bodies.length === 0) {
    throw new Error('no body files found — run "pnpm tsx src/data/ingestion/normalize.ts"');
  }
  return bodies;
}

/** Shared instance built from the shipped catalogue. */
export const objectRegistry = new ObjectRegistry(loadCatalogue());
