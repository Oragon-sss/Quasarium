import { z } from 'zod';
import {
  celestialBodySchema,
  validateCatalogue,
  type CelestialBody,
  type FieldProvenance,
} from '../src/data/schema/celestialBody';

export const DRAFT_IDS = ['mimas', 'tethys', 'hyperion', 'umbriel'] as const;
const positive = z.number().finite().positive();
const angle = z.number().finite().min(0).lt(360);
export const moonSnapshotSchema = z
  .object({
    retrievedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    physicalSource: z.literal('https://ssd.jpl.nasa.gov/sats/phys_par/'),
    orbitSource: z.literal('https://ssd.jpl.nasa.gov/sats/elem/'),
    gSource: z.literal('https://physics.nist.gov/cuu/Constants/Table/allascii.txt'),
    g: z
      .object({
        value: positive,
        sigma: positive,
        unit: z.literal('m^3 kg^-1 s^-2'),
        adjustment: z.literal('CODATA 2022'),
      })
      .strict(),
    bodies: z
      .array(
        z
          .object({
            id: z.enum(DRAFT_IDS),
            parentId: z.enum(['saturn', 'uranus']),
            ru: z.string().min(1),
            en: z.string().min(1),
            gmKm3S2: positive,
            gmSigmaKm3S2: positive,
            gmModel: z.enum(['SAT441', 'URA111']),
            radiusKm: positive,
            radiusSigmaKm: positive,
            densityGCm3: positive,
            densitySigmaGCm3: positive,
            orbit: z
              .object({
                model: z.enum(['SAT441', 'URA182']),
                frame: z.enum(['Laplace plane', 'Equatorial plane']),
                epoch: z.literal('2000-01-01.5'),
                aKm: positive,
                e: z.number().finite().min(0).lt(1),
                omegaDeg: angle,
                meanAnomalyDeg: angle,
                inclinationDeg: z.number().finite().min(0).max(180),
                nodeDeg: angle,
                periodDays: positive,
                laplacePole: z
                  .object({
                    raDeg: angle,
                    decDeg: z.number().min(-90).max(90),
                    tiltDeg: z.number().min(0).max(180),
                  })
                  .strict()
                  .nullable(),
              })
              .strict(),
          })
          .strict(),
      )
      .length(4),
  })
  .strict()
  .superRefine((snapshot, ctx) => {
    const ids = new Set<string>();
    for (const [i, body] of snapshot.bodies.entries()) {
      if (ids.has(body.id))
        ctx.addIssue({ code: 'custom', path: ['bodies', i, 'id'], message: 'duplicate draft' });
      ids.add(body.id);
      const uranian = body.id === 'umbriel';
      if (
        body.parentId !== (uranian ? 'uranus' : 'saturn') ||
        body.gmModel !== (uranian ? 'URA111' : 'SAT441') ||
        body.orbit.model !== (uranian ? 'URA182' : 'SAT441') ||
        body.orbit.frame !== (uranian ? 'Equatorial plane' : 'Laplace plane') ||
        (body.orbit.laplacePole === null) !== uranian
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['bodies', i],
          message: 'reviewed parent/frame/model/pole combination differs',
        });
      }
    }
  });
export type MoonSnapshot = z.infer<typeof moonSnapshotSchema>;

/** Pure, offline conversion; deliberately never writes to src/data/bodies. */
export function buildMoonDrafts(input: unknown): CelestialBody[] {
  const snapshot = moonSnapshotSchema.parse(input);
  const gKm = snapshot.g.value * 1e-9; // m³ -> km³; kg and seconds unchanged.
  return snapshot.bodies.map((row) => {
    const provenance: FieldProvenance[] = [
      {
        field: 'physical.radiusKm',
        source: 'JPL satellite physical parameters',
        sourceUrl: snapshot.physicalSource,
        retrievedAt: snapshot.retrievedAt,
        uncertainty: row.radiusSigmaKm,
        note: 'Volume-equivalent mean radius; not a triaxial shape model.',
      },
      {
        field: 'physical.massKg',
        source: 'JPL GM + NIST CODATA 2022 G',
        sourceUrl: snapshot.physicalSource,
        retrievedAt: snapshot.retrievedAt,
        note: `Derived mass = GM/G: GM=${row.gmKm3S2} km^3/s^2 (${row.gmModel}), G=${snapshot.g.value} m^3 kg^-1 s^-2 ×1e-9. NIST ${snapshot.g.adjustment}: ${snapshot.gSource}. Input sigmas retained in source snapshot; mass uncertainty not propagated, output digits are not measured precision.`,
      },
      {
        field: 'physical.densityGCm3',
        source: 'JPL satellite physical parameters',
        sourceUrl: snapshot.physicalSource,
        retrievedAt: snapshot.retrievedAt,
        uncertainty: row.densitySigmaGCm3,
        note: 'Published mean density, itself derived by JPL; not an independent measurement.',
      },
    ];
    const orbit = {
      semiMajorAxisKm: row.orbit.aKm,
      eccentricity: row.orbit.e,
      inclinationDeg: row.orbit.inclinationDeg,
      orbitalPeriodDays: row.orbit.periodDays,
      longitudeOfAscendingNodeDeg: row.orbit.nodeDeg,
      argumentOfPeriapsisDeg: row.orbit.omegaDeg,
      meanAnomalyAtEpochDeg: row.orbit.meanAnomalyDeg,
      epoch: row.orbit.epoch,
      referenceFrame: row.orbit.frame,
    };
    for (const key of Object.keys(orbit))
      provenance.push({
        field: `orbit.${key}`,
        source: `JPL mean elements · ${row.orbit.model}`,
        sourceUrl: snapshot.orbitSource,
        retrievedAt: snapshot.retrievedAt,
        note: `${row.orbit.frame}; complete row kept in source-2026-10-25.json, not transformed to scene coordinates.`,
      });
    return celestialBodySchema.parse({
      id: row.id,
      kind: 'moon',
      parentId: row.parentId,
      names: { ru: row.ru, en: row.en },
      physical: {
        radiusKm: row.radiusKm,
        equatorialRadiusKm: null,
        polarRadiusKm: null,
        massKg: row.gmKm3S2 / gKm,
        densityGCm3: row.densityGCm3,
        surfaceGravityMs2: null,
        rotationPeriodHours: null,
        axialTiltDeg: null,
      },
      orbit,
      environment: {
        meanTemperatureK: null,
        minTemperatureK: null,
        maxTemperatureK: null,
        atmosphere: null,
        hasRings: null,
      },
      satellites: null,
      highlights: [],
      presentation: { defaultTextureSet: row.id },
      provenance,
      todo: [
        'TODO(data): physical.equatorialRadiusKm, polarRadiusKm — a mean radius does not specify a shape',
        'TODO(data): physical.surfaceGravityMs2 — source/definition and shape dependence need review',
        'TODO(data): physical.rotationPeriodHours — do not assume synchronous or uniform rotation',
        'TODO(data): physical.axialTiltDeg — source and reference convention need review',
        'TODO(data): environment.meanTemperatureK, minTemperatureK, maxTemperatureK — source, layer and range need review',
        'TODO(data): environment.atmosphere — not established by the consulted numerical tables',
        'TODO(data): environment.hasRings — absence is not inferred from an omitted column',
        'TODO(data): highlights — editorial claims and citations pending',
      ],
    });
  });
}

export function validateDrafts(
  active: CelestialBody[],
  drafts: CelestialBody[],
  planned: Array<{ id: string; parentId: string }>,
): string[] {
  const errors = validateCatalogue([...active, ...drafts]).errors;
  const seen = new Set<string>();
  for (const draft of drafts) {
    if (seen.has(draft.id)) errors.push(`duplicate draft: ${draft.id}`);
    seen.add(draft.id);
    if (active.some((body) => body.id === draft.id)) errors.push(`draft already active: ${draft.id}`);
    if (!planned.some((body) => body.id === draft.id && body.parentId === draft.parentId))
      errors.push(`draft outside approved plan: ${draft.id}`);
    if (draft.provenance.length !== new Set(draft.provenance.map((entry) => entry.field)).size)
      errors.push(`duplicate draft provenance: ${draft.id}`);
    const { radiusKm, massKg, densityGCm3 } = draft.physical;
    if (draft.kind !== 'moon' || radiusKm === null || massKg === null || densityGCm3 === null) {
      errors.push(`incomplete scientific draft: ${draft.id}`);
      continue;
    }
    const density = massKg / ((4 / 3) * Math.PI * (radiusKm * 1000) ** 3) / 1000;
    if (Math.abs(density / densityGCm3 - 1) > 0.01) errors.push(`draft density mismatch: ${draft.id}`);
  }
  for (const body of planned) if (!seen.has(body.id)) errors.push(`missing draft: ${body.id}`);
  return errors;
}
