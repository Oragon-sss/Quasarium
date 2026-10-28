import { z } from 'zod';

/**
 * The shape of a celestial body in Quasarium.
 *
 * One rule governs this file above all others: a field that carries a value
 * must carry a source. No verified source means null, never a plausible-looking
 * number. An educational atlas that invents figures has no reason to exist.
 *
 * Everything here is in real units. Nothing is adjusted to look good on screen;
 * that is the CoordinateMapper's job (docs/adr/0001).
 */

export const bodyKindSchema = z.enum(['star', 'planet', 'moon', 'dwarf_planet', 'small_body']);
export type BodyKind = z.infer<typeof bodyKindSchema>;

/** ISO 8601 calendar date, e.g. '2026-08-20'. */
const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected an ISO date, e.g. 2026-08-20');

/**
 * Where a value came from. Attached per field rather than per body, because
 * a single body routinely draws on several sources.
 */
export const fieldProvenanceSchema = z.object({
  /** Dotted path of the field this describes, e.g. 'physical.radiusKm'. */
  field: z.string().min(1),
  source: z.string().min(1),
  sourceUrl: z.string().url(),
  retrievedAt: isoDateSchema,
  /** How the value was obtained if it is not a direct quote — a derivation, a unit change, a rounding. */
  note: z.string().optional(),
  /** Published uncertainty, in the same unit as the value. */
  uncertainty: z.number().nonnegative().optional(),
});
export type FieldProvenance = z.infer<typeof fieldProvenanceSchema>;

export const physicalSchema = z.object({
  radiusKm: z.number().positive().nullable(),
  equatorialRadiusKm: z.number().positive().nullable(),
  polarRadiusKm: z.number().positive().nullable(),
  massKg: z.number().positive().nullable(),
  densityGCm3: z.number().positive().nullable(),
  surfaceGravityMs2: z.number().positive().nullable(),
  /** Negative means retrograde rotation. Venus and Uranus are the reason this is signed. */
  rotationPeriodHours: z.number().nullable(),
  axialTiltDeg: z.number().min(0).max(180).nullable(),
});

/**
 * Keplerian elements. An element set without an epoch and a reference frame is
 * not data, it is a number with no meaning, so both are required whenever any
 * element is present.
 */
export const orbitSchema = z.object({
  semiMajorAxisKm: z.number().positive().nullable(),
  eccentricity: z.number().min(0).lt(1).nullable(),
  inclinationDeg: z.number().min(0).max(180).nullable(),
  orbitalPeriodDays: z.number().positive().nullable(),
  longitudeOfAscendingNodeDeg: z.number().nullable(),
  argumentOfPeriapsisDeg: z.number().nullable(),
  meanAnomalyAtEpochDeg: z.number().nullable(),
  epoch: z.string().min(1).nullable(),
  referenceFrame: z.string().min(1).nullable(),
  /** Optional explicit common-clock adapter; absent on historical records. */
  epochJdTdb: z.number().finite().positive().optional(),
  framePoleRaDeg: z.number().finite().min(0).lt(360).optional(),
  framePoleDecDeg: z.number().finite().min(-90).max(90).optional(),
});

export const environmentSchema = z.object({
  meanTemperatureK: z.number().positive().nullable(),
  minTemperatureK: z.number().positive().nullable(),
  maxTemperatureK: z.number().positive().nullable(),
  atmosphere: z.string().nullable(),
  hasRings: z.boolean().nullable(),
});

export const satellitesSchema = z.object({
  /** Changes as new moons are confirmed, which is why the date below is mandatory. */
  knownCount: z.number().int().nonnegative().nullable(),
  knownCountAsOf: isoDateSchema.nullable(),
  /** The subset shown in the MVP. The UI must say "major moons", never "moons". */
  featured: z.array(z.string()),
});

/**
 * The only part of a body that exists for the sake of the picture. It takes no
 * part in any scientific calculation.
 */
export const presentationSchema = z.object({
  visualScaleHint: z.number().positive().optional(),
  defaultTextureSet: z.string().min(1),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});

export const celestialBodySchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'id must be a lowercase slug'),
    kind: bodyKindSchema,
    /** Sourced dynamical groups; a dwarf planet such as Ceres can also belong to the main belt. */
    classification: z
      .object({ groups: z.array(z.enum(['main_belt', 'trojan', 'near_earth', 'centaur'])).min(1) })
      .strict()
      .optional(),
    parentId: z.string().nullable(),
    names: z.object({
      ru: z.string().min(1),
      en: z.string().min(1),
      designation: z.string().optional(),
      /** Search aliases/nicknames, not a replacement for the official designation. */
      aliases: z.array(z.string().min(1)).optional(),
    }),
    physical: physicalSchema,
    orbit: orbitSchema.nullable(),
    environment: environmentSchema,
    satellites: satellitesSchema.nullable(),
    highlights: z.array(z.string()).max(3),
    presentation: presentationSchema,
    provenance: z.array(fieldProvenanceSchema),
    /** Fields deliberately left empty for want of a source, so gaps are visible rather than silent. */
    todo: z.array(z.string()).default([]),
  })
  .superRefine((body, ctx) => {
    const sourced = new Set(body.provenance.map((entry) => entry.field));

    /** Walks the object and reports every populated leaf that has no source. */
    const requireSource = (group: Record<string, unknown>, prefix: string): void => {
      for (const [key, value] of Object.entries(group)) {
        if (value === null || value === undefined) continue;
        if (Array.isArray(value) && value.length === 0) continue;

        const path = `${prefix}.${key}`;
        if (!sourced.has(path)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: path.split('.'),
            message: `${path} has a value but no provenance entry. A field without a source must be null.`,
          });
        }
      }
    };

    requireSource(body.physical, 'physical');
    if (body.classification) {
      requireSource(body.classification, 'classification');
      if (!['small_body', 'dwarf_planet'].includes(body.kind))
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['classification'],
          message: 'Small-body groups require a small body or dwarf planet.',
        });
      if (new Set(body.classification.groups).size !== body.classification.groups.length)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['classification', 'groups'],
          message: 'Duplicate dynamical group.',
        });
    }
    requireSource(body.environment, 'environment');
    if (body.orbit) requireSource(body.orbit, 'orbit');
    if (
      body.orbit &&
      (body.orbit.framePoleRaDeg === undefined) !== (body.orbit.framePoleDecDeg === undefined)
    )
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['orbit'],
        message: 'A frame pole requires both RA and declination.',
      });

    // Orbital elements are meaningless without an epoch and a frame.
    if (body.orbit) {
      const hasElements =
        body.orbit.semiMajorAxisKm !== null ||
        body.orbit.eccentricity !== null ||
        body.orbit.inclinationDeg !== null;

      if (hasElements && (body.orbit.epoch === null || body.orbit.referenceFrame === null)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['orbit', 'epoch'],
          message: 'Orbital elements require both an epoch and a reference frame.',
        });
      }
    }

    // A moon count without a date silently rots.
    if (body.satellites && body.satellites.knownCount !== null && body.satellites.knownCountAsOf === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['satellites', 'knownCountAsOf'],
        message: 'knownCount requires knownCountAsOf: the number of known moons changes over time.',
      });
    }

    // Only the Sun sits at the root of the system.
    if (body.kind !== 'star' && body.parentId === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['parentId'],
        message: 'Only a star may have no parent.',
      });
    }
  });

export type CelestialBody = z.infer<typeof celestialBodySchema>;

/** Validates a whole catalogue and checks the relations between its bodies. */
export function validateCatalogue(bodies: unknown[]): { bodies: CelestialBody[]; errors: string[] } {
  const errors: string[] = [];
  const parsed: CelestialBody[] = [];

  for (const candidate of bodies) {
    const result = celestialBodySchema.safeParse(candidate);
    if (result.success) {
      parsed.push(result.data);
    } else {
      const id =
        typeof candidate === 'object' && candidate !== null && 'id' in candidate
          ? String((candidate as { id: unknown }).id)
          : '<unknown>';
      for (const issue of result.error.issues) {
        errors.push(`${id}: ${issue.path.join('.')} — ${issue.message}`);
      }
    }
  }

  const byId = new Map(parsed.map((body) => [body.id, body]));

  for (const body of parsed) {
    if (body.parentId !== null && !byId.has(body.parentId)) {
      errors.push(`${body.id}: parentId "${body.parentId}" refers to a body that does not exist`);
    }

    if (body.satellites) {
      for (const moonId of body.satellites.featured) {
        const moon = byId.get(moonId);
        if (!moon) {
          errors.push(`${body.id}: featured moon "${moonId}" does not exist`);
        } else if (moon.parentId !== body.id) {
          errors.push(`${body.id}: featured moon "${moonId}" has parentId "${moon.parentId}"`);
        }
      }
    }

    // Walk up to the root; a cycle would otherwise hang the renderer.
    const seen = new Set<string>([body.id]);
    let cursor = body.parentId;
    while (cursor !== null) {
      if (seen.has(cursor)) {
        errors.push(`${body.id}: parent chain forms a cycle`);
        break;
      }
      seen.add(cursor);
      cursor = byId.get(cursor)?.parentId ?? null;
    }
  }

  return { bodies: parsed, errors };
}
