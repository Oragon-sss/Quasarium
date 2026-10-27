import { z } from 'zod';

const text = z.string().min(1);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const slug = z.string().regex(/^[a-z0-9-]+$/);
export const satelliteHosts = [
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'ceres',
  'pluto',
  'eris',
  'haumea',
  'makemake',
] as const;
export const satelliteEntrySchema = z
  .object({
    id: slug,
    parentId: slug,
    iauNumber: z.number().int().positive().nullable(),
    iauName: text.nullable(),
    designations: z.array(text),
    aliases: z.array(text),
    confirmation: z.literal('confirmed'),
    evidence: z
      .array(z.object({ sourceId: slug, locator: text, reference: text.nullable() }).strict())
      .min(1),
  })
  .strict()
  .superRefine((entry, ctx) => {
    if (!entry.iauName && entry.designations.length === 0)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'satellite has no name or designation' });
  });
export type SatelliteEntry = z.infer<typeof satelliteEntrySchema>;

/** Identity/membership only: this deliberately contains no invented physical/orbital parameters. */
export const satelliteCatalogueSchema = z
  .object({
    version: z.literal(1),
    asOf: date,
    scope: z.literal('confirmed-satellites-of-eight-planets-and-five-dwarfs'),
    sources: z.array(
      z
        .object({
          id: slug,
          url: z.string().url(),
          retrievedAt: date,
          sha256: z.string().regex(/^[a-f0-9]{64}$/),
        })
        .strict(),
    ),
    hosts: z.array(
      z
        .object({
          id: slug,
          count: z.number().int().nonnegative(),
          completenessSourceIds: z.array(slug).min(1),
        })
        .strict(),
    ),
    satellites: z.array(satelliteEntrySchema),
  })
  .strict()
  .superRefine((catalogue, ctx) => {
    const unique = (values: string[], label: string) => {
      if (new Set(values).size !== values.length)
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `duplicate ${label}` });
    };
    unique(
      catalogue.sources.map((source) => source.id),
      'source',
    );
    unique(
      catalogue.hosts.map((host) => host.id),
      'host',
    );
    unique(
      catalogue.satellites.map((entry) => entry.id),
      'satellite ID',
    );
    const sources = new Set(catalogue.sources.map((source) => source.id));
    const hosts = new Set(catalogue.hosts.map((host) => host.id));
    if ([...hosts].sort().join(',') !== [...satelliteHosts].sort().join(','))
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'satellite scope requires all thirteen approved hosts',
      });
    for (const source of catalogue.sources)
      if (source.retrievedAt !== catalogue.asOf)
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `source snapshot date differs ${source.id}` });
    const identities = new Set<string>();
    for (const entry of catalogue.satellites) {
      if (satelliteKeys(entry).length === 0)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `satellite has no stable identifier ${entry.id}`,
        });
      if (satelliteKeys(entry).length === 0)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `satellite has no stable identifier ${entry.id}`,
        });
      if (!hosts.has(entry.parentId))
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `unknown host ${entry.parentId}` });
      for (const evidence of entry.evidence)
        if (!sources.has(evidence.sourceId))
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `unknown source ${evidence.sourceId}` });
      for (const key of satelliteKeys(entry)) {
        if (identities.has(key))
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `duplicate satellite identity ${key}` });
        identities.add(key);
      }
    }
    for (const host of catalogue.hosts) {
      if (host.count !== catalogue.satellites.filter((entry) => entry.parentId === host.id).length)
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `host count mismatch ${host.id}` });
      for (const id of host.completenessSourceIds)
        if (!sources.has(id))
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `unknown completeness source ${id}` });
    }
  });
export type SatelliteCatalogue = z.infer<typeof satelliteCatalogueSchema>;

export function normalizeDesignation(value: string): string {
  return value.toUpperCase().replace(/\s+/gu, '');
}

/** A name can change; only an IAU number or provisional designation matches identity. */
export function satelliteKeys(
  entry: Pick<SatelliteEntry, 'parentId' | 'iauNumber' | 'iauName' | 'designations'>,
): string[] {
  return [
    ...(entry.parentId === 'earth' &&
    entry.iauName === 'Moon' &&
    entry.iauNumber === null &&
    entry.designations.length === 0
      ? ['earth/moon']
      : []),
    ...(entry.iauNumber === null ? [] : [`${entry.parentId}/iau/${entry.iauNumber}`]),
    ...entry.designations.map((value) => `${entry.parentId}/designation/${normalizeDesignation(value)}`),
  ];
}
