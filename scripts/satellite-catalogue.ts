import { z } from 'zod';
import { createHash } from 'node:crypto';
import {
  satelliteCatalogueSchema,
  satelliteKeys,
  satelliteHosts,
  type SatelliteCatalogue,
  type SatelliteEntry,
} from '../src/data/schema/satelliteCatalogue';

const text = z.string().min(1);
export const satelliteSourceManifestSchema = z
  .object({
    snapshotDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    sources: z.array(
      z
        .object({
          id: text,
          file: z.string().regex(/^[a-z0-9-]+\.(?:html|json|js)$/),
          url: z.string().url(),
          role: z.enum(['membership', 'completeness', 'context']),
          retrievedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          sha256: z.string().regex(/^[a-f0-9]{64}$/),
        })
        .strict(),
    ),
  })
  .strict();
export type SatelliteSourceManifest = z.infer<typeof satelliteSourceManifestSchema>;

/** Checks exact archived bytes, not a re-serialised or silently re-encoded source. */
export function verifySatelliteSources(
  manifest: SatelliteSourceManifest,
  raw: Record<string, Uint8Array>,
): Record<string, string> {
  const ids = new Set<string>();
  const paths = new Set<string>();
  const files: Record<string, string> = {};
  for (const source of manifest.sources) {
    if (ids.has(source.id) || paths.has(source.file))
      throw new Error('duplicate source in satellite manifest');
    ids.add(source.id);
    paths.add(source.file);
    if (source.retrievedAt !== manifest.snapshotDate) throw new Error(`source date differs ${source.id}`);
    const bytes = raw[source.file];
    if (!bytes) throw new Error(`missing source bytes ${source.id}`);
    if (createHash('sha256').update(bytes).digest('hex') !== source.sha256)
      throw new Error(`raw source checksum mismatch ${source.id}`);
    files[source.id] = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  for (const sourceId of [
    'jpl-discovery',
    'jpl-small-body',
    'nasa-mercury',
    'nasa-venus',
    'nasa-ceres',
    'nasa-moon',
  ])
    if (!ids.has(sourceId)) throw new Error(`missing satellite source ${sourceId}`);
  return files;
}

const discoveryHosts = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const smallBodyHosts: Record<string, string> = {
  '1': 'ceres',
  '134340': 'pluto',
  '136199': 'eris',
  '136108': 'haumea',
  '136472': 'makemake',
};

function htmlText(value: string, strictEntities = true): string {
  const entities: Record<string, string> = { nbsp: ' ', amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };
  return value
    .replace(/<[^>]*>/gu, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/giu, (_, entity: string) => {
      if (entity.toLowerCase().startsWith('#x')) return String.fromCodePoint(parseInt(entity.slice(2), 16));
      if (entity.startsWith('#')) return String.fromCodePoint(parseInt(entity.slice(1), 10));
      if (!(entity.toLowerCase() in entities)) {
        if (!strictEntities) return `&${entity};`;
        throw new Error(`unsupported source entity &${entity};`);
      }
      return entities[entity.toLowerCase()]!;
    })
    .replace(/\s+/gu, ' ')
    .trim();
}

export function romanNumber(value: string): number {
  const values: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  if (!/^(?=.)M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/u.test(value))
    throw new Error(`invalid IAU Roman number ${value}`);
  return [...value].reduce((sum, char, index) => {
    const current = values[char]!;
    return sum + (current < (values[value[index + 1] ?? ''] ?? 0) ? -current : current);
  }, 0);
}

type SourceEntry = Omit<SatelliteEntry, 'id' | 'aliases'>;
export function parseDiscovery(html: string): { entries: SourceEntry[]; counts: Record<string, number> } {
  if (!/officially recognized by the[\s\S]*?International Astronomical Union/u.test(html))
    throw new Error('JPL confirmation policy missing');
  const tables = [
    ...html.matchAll(/<table\b[^>]*class="[^"]*\bsat-discovery\b[^"]*"[^>]*>([\s\S]*?)<\/table>/gu),
  ];
  if (tables.length !== 1) throw new Error('expected exactly one JPL discovery table');
  const entries: SourceEntry[] = [];
  const counts: Record<string, number> = {};
  let parentId: string | null = null;
  for (const row of tables[0]![1]!.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gu)) {
    if (/<th\b/u.test(row[1]!)) continue;
    const cells = [...row[1]!.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gu)].map((cell) => htmlText(cell[1]!));
    if (cells.length === 1) {
      const header = /^Satellites of (?:Dwarf Planet )?([A-Za-z]+): (\d+)$/u.exec(cells[0]!);
      if (!header) throw new Error(`unknown discovery header ${cells[0]}`);
      parentId = header[1]!.toLowerCase();
      if (!discoveryHosts.includes(parentId) || parentId in counts)
        throw new Error(`unexpected discovery host ${parentId}`);
      counts[parentId] = Number(header[2]);
      continue;
    }
    if (cells.length !== 6 || !parentId) throw new Error('malformed JPL discovery row');
    const [number, name, designation, year, , reference] = cells as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    const designations = designation ? designation.split(/\s*=\s*/u) : [];
    const designationCode: Record<string, string> = {
      mars: 'M',
      jupiter: 'J',
      saturn: 'S',
      uranus: 'U',
      neptune: 'N',
      pluto: 'P',
    };
    const designationPattern = new RegExp(
      `^S/\\d{4} (?:${designationCode[parentId]}\\s*\\d+${parentId === 'pluto' ? '|\\(134340\\) \\d+' : ''})$`,
      'u',
    );
    if (designations.some((value) => !designationPattern.test(value)))
      throw new Error(`unsupported provisional designation ${designation}`);
    entries.push({
      parentId,
      iauNumber: number ? romanNumber(number) : null,
      iauName: name || null,
      designations,
      confirmation: 'confirmed',
      evidence: [
        {
          sourceId: 'jpl-discovery',
          locator: `${parentId}: ${number || designation}; discovery year ${year}`,
          reference: reference || null,
        },
      ],
    });
  }
  for (const host of discoveryHosts)
    if (!(host in counts) || entries.filter((entry) => entry.parentId === host).length !== counts[host])
      throw new Error(`JPL header/row count mismatch ${host}`);
  const total = /A total of (\d+) planetary satellites/u.exec(html)?.[1];
  if (!total || Number(total) !== entries.length) throw new Error('JPL total/row count mismatch');
  return { entries, counts };
}

const apiSchema = z.object({
  signature: z.object({ source: z.literal('NASA/JPL Small-Body Satellites API'), version: z.literal('1.0') }),
  count: z.union([z.string().regex(/^\d+$/), z.number().int().nonnegative()]),
  data: z.array(
    z.object({ sat: z.object({ pdes: z.string(), confirmed: z.string() }).passthrough() }).passthrough(),
  ),
});
const selectedSatelliteSchema = z.object({
  confirmed: z.enum(['Y', 'N']),
  pdes: text,
  iau_name: z.string(),
  iau_num: z.number().int().positive().nullable(),
  sat_fullname: text,
  ref: text,
});

export function parseSmallBodySatellites(raw: unknown): {
  entries: SourceEntry[];
  excludedUnconfirmed: number;
} {
  const api = apiSchema.parse(raw);
  if (Number(api.count) !== api.data.length) throw new Error('JPL API count/row mismatch');
  const entries: SourceEntry[] = [];
  let excludedUnconfirmed = 0;
  for (const row of api.data) {
    const parentId = smallBodyHosts[row.sat.pdes];
    if (!parentId) continue;
    const sat = selectedSatelliteSchema.parse(row.sat);
    if (sat.confirmed === 'N') {
      excludedUnconfirmed++;
      continue;
    }
    const designation = /^S\/\d{4} \(\d+\) \d+$/u.test(sat.sat_fullname) ? sat.sat_fullname : null;
    if (sat.iau_num === null && !designation) throw new Error(`unidentifiable satellite ${sat.sat_fullname}`);
    entries.push({
      parentId,
      iauNumber: sat.iau_num,
      iauName: sat.iau_name || null,
      designations: designation ? [designation] : [],
      confirmation: 'confirmed',
      evidence: [{ sourceId: 'jpl-small-body', locator: sat.sat_fullname, reference: sat.ref }],
    });
  }
  return { entries, excludedUnconfirmed };
}

export interface SatelliteLink {
  id: string;
  parentId: string;
  name: string;
  aliases: string[];
}

function initialId(entry: SourceEntry, links: SatelliteLink[]): string {
  if (entry.parentId === 'earth' && entry.iauName === 'Moon') return 'moon';
  const link = links.filter(
    (candidate) => candidate.parentId === entry.parentId && candidate.name === entry.iauName,
  );
  if (link.length > 1) throw new Error(`ambiguous existing body link ${entry.iauName}`);
  if (link[0]) return link[0].id;
  if (entry.iauNumber !== null) return `${entry.parentId}-iau-${entry.iauNumber}`;
  return `${entry.parentId}-${entry.designations[0]!.toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/-$/u, '')}`;
}

/** Reuses previous IDs when a designation gains an official number/name; never matches a name alone. */
export function assignSatelliteIdentities(
  entries: SourceEntry[],
  links: SatelliteLink[],
  previous?: SatelliteCatalogue,
): SatelliteEntry[] {
  const previousKeys = new Map<string, SatelliteEntry>();
  if (previous)
    for (const entry of satelliteCatalogueSchema.parse(previous).satellites)
      for (const key of satelliteKeys(entry)) previousKeys.set(key, entry);
  return entries
    .map((entry) => {
      const matches = new Map(
        satelliteKeys(entry).flatMap((key) => {
          const found = previousKeys.get(key);
          return found ? [[found.id, found] as const] : [];
        }),
      );
      if (matches.size > 1) throw new Error(`conflicting historical identities ${entry.iauName}`);
      const old = [...matches.values()][0];
      const link = links.find((candidate) => candidate.id === (old?.id ?? initialId(entry, links)));
      return {
        ...entry,
        id: old?.id ?? initialId(entry, links),
        designations: [...new Set([...(old?.designations ?? []), ...entry.designations])],
        aliases: [
          ...new Set([
            ...(old?.aliases ?? []),
            ...(old?.iauName ? [old.iauName] : []),
            ...(entry.iauName ? [entry.iauName] : []),
            ...entry.designations,
            ...(link?.aliases ?? []),
          ]),
        ].sort(),
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id, 'en'));
}

export function diffSatelliteCatalogues(previous: SatelliteCatalogue, next: SatelliteCatalogue) {
  const before = satelliteCatalogueSchema.parse(previous);
  const after = satelliteCatalogueSchema.parse(next);
  const oldIds = new Map(before.satellites.map((entry) => [entry.id, entry]));
  const newIds = new Map(after.satellites.map((entry) => [entry.id, entry]));
  return {
    added: after.satellites.filter((entry) => !oldIds.has(entry.id)).map((entry) => entry.id),
    removed: before.satellites.filter((entry) => !newIds.has(entry.id)).map((entry) => entry.id),
    renamed: after.satellites
      .filter((entry) => oldIds.has(entry.id) && oldIds.get(entry.id)!.iauName !== entry.iauName)
      .map((entry) => ({ id: entry.id, before: oldIds.get(entry.id)!.iauName, after: entry.iauName })),
    updatedIdentifiers: after.satellites
      .filter((entry) => {
        const old = oldIds.get(entry.id);
        return (
          old &&
          (old.iauNumber !== entry.iauNumber || old.designations.join('\n') !== entry.designations.join('\n'))
        );
      })
      .map((entry) => ({
        id: entry.id,
        before: {
          iauNumber: oldIds.get(entry.id)!.iauNumber,
          designations: oldIds.get(entry.id)!.designations,
        },
        after: { iauNumber: entry.iauNumber, designations: entry.designations },
      })),
  };
}

export function buildSatelliteCatalogue(
  manifest: SatelliteSourceManifest,
  files: Record<string, string>,
  links: SatelliteLink[],
  previous?: SatelliteCatalogue,
) {
  const discovery = parseDiscovery(files['jpl-discovery']!);
  const small = parseSmallBodySatellites(JSON.parse(files['jpl-small-body']!) as unknown);
  const entries = [...discovery.entries];
  const seen = new Map(entries.flatMap((entry) => satelliteKeys(entry).map((key) => [key, entry] as const)));
  let crossChecks = 0;
  for (const entry of small.entries) {
    const match = satelliteKeys(entry)
      .map((key) => seen.get(key))
      .find(Boolean);
    if (entry.parentId === 'pluto') {
      if (!match || match.iauName !== entry.iauName) throw new Error('Pluto cross-source mismatch');
      match.evidence.push(...entry.evidence);
      crossChecks++;
    } else {
      if (match) throw new Error(`duplicate small-body satellite ${entry.iauName}`);
      entries.push(entry);
      for (const key of satelliteKeys(entry)) seen.set(key, entry);
    }
  }
  if (crossChecks !== discovery.counts['pluto']) throw new Error('incomplete Pluto cross-check');
  if (entries.some((entry) => entry.parentId === 'ceres'))
    throw new Error('Ceres zero conflicts with confirmed API row');
  for (const host of ['eris', 'haumea', 'makemake'])
    if (!entries.some((entry) => entry.parentId === host))
      throw new Error(`missing confirmed dwarf rows ${host}`);
  const assertions = [
    ['nasa-mercury', "Mercury doesn't have moons."],
    ['nasa-venus', "Venus is one of only two planets in our solar system that doesn't have a moon"],
    ['nasa-ceres', 'Ceres does not have any moons.'],
    ['nasa-moon', "The Moon is Earth's only natural satellite."],
  ];
  for (const [id, assertion] of assertions)
    if (
      !htmlText(files[id!]!.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gu, ''), false).includes(
        assertion!,
      )
    )
      throw new Error(`completeness assertion missing ${id}`);
  entries.push({
    parentId: 'earth',
    iauNumber: null,
    iauName: 'Moon',
    designations: [],
    confirmation: 'confirmed',
    evidence: [
      { sourceId: 'nasa-moon', locator: "10 things: Earth's only natural satellite", reference: null },
    ],
  });
  // Zero is supported by an explicit NASA statement, never inferred from a missing API row.
  const completeness: Record<string, string[]> = {
    mercury: ['nasa-mercury'],
    venus: ['nasa-venus'],
    earth: ['nasa-moon'],
    ceres: ['nasa-ceres'],
    eris: ['jpl-small-body'],
    haumea: ['jpl-small-body'],
    makemake: ['jpl-small-body'],
    ...Object.fromEntries(discoveryHosts.map((id) => [id, ['jpl-discovery']])),
  };
  // The Moon has no IAU number/provisional designation in these sources: keep its existing URL ID.
  const identified = assignSatelliteIdentities(entries, links, previous);
  const catalogue = satelliteCatalogueSchema.parse({
    version: 1,
    asOf: manifest.snapshotDate,
    scope: 'confirmed-satellites-of-eight-planets-and-five-dwarfs',
    sources: manifest.sources
      .filter((source) => source.role !== 'context')
      .map(({ id, url, retrievedAt, sha256 }) => ({ id, url, retrievedAt, sha256 })),
    hosts: satelliteHosts.map((id) => ({
      id,
      count: identified.filter((entry) => entry.parentId === id).length,
      completenessSourceIds: completeness[id]!,
    })),
    satellites: identified,
  });
  for (const link of links)
    if (!catalogue.satellites.some((entry) => entry.id === link.id && entry.parentId === link.parentId))
      throw new Error(`existing body missing from confirmed catalogue ${link.id}`);
  return {
    catalogue,
    audit: {
      discoveryRows: discovery.entries.length,
      smallBodyRows: small.entries.length,
      plutoCrossChecks: crossChecks,
      excludedUnconfirmed: small.excludedUnconfirmed,
      linkedRecords: links.length,
      unnamed: catalogue.satellites.filter((entry) => entry.iauName === null).length,
      changes: previous ? diffSatelliteCatalogues(previous, catalogue) : null,
    },
  };
}
