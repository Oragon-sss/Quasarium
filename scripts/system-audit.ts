import type { CelestialBody } from '../src/data/schema/celestialBody';
import type { SatelliteCatalogue } from '../src/data/schema/satelliteCatalogue';
import type { SatelliteParameters } from './satellite-parameters';

/** Cross-package reconciliation of the frozen census, not a new live census or ephemeris. */
export function auditSystem(
  bodies: CelestialBody[],
  census: SatelliteCatalogue,
  parameters: SatelliteParameters[],
) {
  const errors: string[] = [];
  const byId = new Map(bodies.map((body) => [body.id, body]));
  const moons = bodies.filter((body) => body.kind === 'moon');
  const identities = new Map(census.satellites.map((row) => [row.id, row]));
  const numeric = new Map(parameters.map((row) => [row.id, row]));
  if (byId.size !== bodies.length) errors.push('duplicate body ID');
  if (numeric.size !== parameters.length) errors.push('duplicate parameter ID');
  for (const row of census.satellites) {
    const model = byId.get(row.id);
    if (!model || model.kind !== 'moon' || model.parentId !== row.parentId)
      errors.push(`missing or mismatched model: ${row.id}`);
    if (!numeric.has(row.id)) errors.push(`missing parameter inventory: ${row.id}`);
  }
  for (const moon of moons)
    if (!identities.has(moon.id)) errors.push(`moon outside frozen census: ${moon.id}`);
  for (const row of parameters) if (!identities.has(row.id)) errors.push(`orphan parameters: ${row.id}`);

  const families = census.hosts.map((host) => {
    const model = byId.get(host.id);
    const children = moons.filter((moon) => moon.parentId === host.id);
    const featured = model?.satellites?.featured ?? [];
    if (!model) errors.push(`missing host: ${host.id}`);
    if (children.length !== host.count) errors.push(`family size: ${host.id}`);
    if (
      new Set(featured).size !== featured.length ||
      featured.length !== children.length ||
      children.some((moon) => !featured.includes(moon.id))
    )
      errors.push(`featured membership: ${host.id}`);
    return {
      id: host.id,
      confirmedInSnapshot: host.count,
      models: children.length,
      featured: featured.length,
      storedKnownCount: model?.satellites?.knownCount ?? null,
      storedCountAsOf: model?.satellites?.knownCountAsOf ?? null,
      schematic: children.filter((moon) => moon.orbit?.semiMajorAxisKm == null).map((moon) => moon.id),
      explicitFrameAdapter: children.filter((moon) => moon.orbit?.epochJdTdb !== undefined).length,
      unknownMeanRadius: children.filter((moon) => moon.physical.radiusKm === null).length,
    };
  });
  // Differences are dispositions, not permission to overwrite one dated source with another.
  const orbitalDispositions = moons.flatMap((body) => {
    const rows = numeric.get(body.id)?.orbits ?? [];
    const orbit = body.orbit;
    if (!orbit)
      return [{ id: body.id, disposition: 'explicit-schematic-no-orbit', alternatives: rows.length }];
    const matches = rows.some((row) =>
      [
        [orbit.semiMajorAxisKm, row.aKm],
        [orbit.eccentricity, row.e],
        [orbit.inclinationDeg, row.inclinationDeg],
        [orbit.longitudeOfAscendingNodeDeg, row.nodeDeg],
        [orbit.argumentOfPeriapsisDeg, row.periapsisDeg],
        [orbit.meanAnomalyAtEpochDeg, row.meanAnomalyDeg],
        [orbit.orbitalPeriodDays, row.periodDays],
      ].every(([a, b]) => a != null && b != null && Math.abs(a - b) < 1e-8),
    );
    if (orbit.epochJdTdb === undefined || !matches)
      return [
        {
          id: body.id,
          disposition:
            orbit.epochJdTdb === undefined ? 'historical-adapter-review' : 'different-dated-orbit-review',
          alternatives: rows.length,
        },
      ];
    return [];
  });
  return {
    identityAsOf: census.asOf,
    interpretation:
      'Frozen source reconciliation; no current census, ephemeris or final-model qualification.',
    totals: {
      bodies: bodies.length,
      moons: moons.length,
      kinds: Object.fromEntries(
        ['star', 'planet', 'dwarf_planet', 'small_body', 'moon'].map((kind) => [
          kind,
          bodies.filter((body) => body.kind === kind).length,
        ]),
      ),
      schematic: families.reduce((n, family) => n + family.schematic.length, 0),
      parameterOrbits: parameters.reduce((n, row) => n + row.orbits.length, 0),
      parameterPhysicalRows: parameters.filter((row) => row.physical !== null).length,
    },
    families,
    orbitalDispositions,
    errors,
  };
}
