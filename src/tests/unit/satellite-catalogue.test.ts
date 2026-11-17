import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { celestialBodySchema } from '@data/schema/celestialBody';
import { satelliteCatalogueSchema } from '@data/schema/satelliteCatalogue';
import {
  assignSatelliteIdentities,
  buildSatelliteCatalogue,
  diffSatelliteCatalogues,
  parseDiscovery,
  parseSmallBodySatellites,
  romanNumber,
  satelliteSourceManifestSchema,
  verifySatelliteSources,
  type SatelliteLink,
} from '../../../scripts/satellite-catalogue';

const root = 'data/raw-snapshots/satellites-2026-10-28';
const manifest = satelliteSourceManifestSchema.parse(
  JSON.parse(readFileSync(`${root}/manifest.json`, 'utf8')),
);
const bytes = Object.fromEntries(
  manifest.sources.map((source) => [source.file, readFileSync(`${root}/${source.file}`)]),
);
const files = verifySatelliteSources(manifest, bytes);
const api = JSON.parse(files['jpl-small-body']!) as {
  count: string;
  data: Array<{ sat: Record<string, unknown> }>;
};
const active = readdirSync('src/data/bodies')
  .filter((file) => file.endsWith('.json'))
  .map((file) => celestialBodySchema.parse(JSON.parse(readFileSync(`src/data/bodies/${file}`, 'utf8'))));
const prepared = ['mimas', 'tethys', 'hyperion', 'umbriel'].map((id) =>
  celestialBodySchema.parse(JSON.parse(readFileSync(`docs/atlas/drafts/${id}.json`, 'utf8'))),
);
const links: SatelliteLink[] = [
  ...active,
  ...prepared.filter((row) => !active.some((body) => body.id === row.id)),
]
  .filter((body) => body.kind === 'moon')
  .map((body) => ({
    id: body.id,
    parentId: body.parentId!,
    name: body.names.en,
    aliases: [body.id, body.names.en, body.names.ru],
  }));
// Moons removed from the atlas (ADR-0008) keep their ids in the frozen catalogue.
const retired = (
  JSON.parse(readFileSync('data/retired-bodies-2026-11-17.json', 'utf8')) as {
    bodies: Array<{ id: string; kind: string; parentId: string; ru: string; en: string }>;
  }
).bodies;
for (const body of retired)
  if (body.kind === 'moon' && !links.some((link) => link.id === body.id))
    links.push({ id: body.id, parentId: body.parentId, name: body.en, aliases: [body.id, body.en, body.ru] });
const { catalogue, audit } = buildSatelliteCatalogue(manifest, files, links);

describe('full confirmed satellite catalogue', () => {
  it('reproduces all 465 identities, thirteen dated host counts and the linked 45 record IDs', () => {
    expect(catalogue.satellites).toHaveLength(465);
    expect(Object.fromEntries(catalogue.hosts.map((host) => [host.id, host.count]))).toEqual({
      mercury: 0,
      venus: 0,
      earth: 1,
      mars: 2,
      jupiter: 115,
      saturn: 293,
      uranus: 29,
      neptune: 16,
      ceres: 0,
      pluto: 5,
      eris: 1,
      haumea: 2,
      makemake: 1,
    });
    expect(audit).toMatchObject({
      discoveryRows: 460,
      smallBodyRows: 9,
      plutoCrossChecks: 5,
      linkedRecords: 465,
      unnamed: 293,
    });
    for (const link of links)
      expect(catalogue.satellites.find((entry) => entry.id === link.id)?.parentId).toBe(link.parentId);
    expect(JSON.parse(readFileSync('data/catalogues/satellites-2026-10-28.json', 'utf8'))).toEqual(catalogue);
    expect(catalogue.satellites.every((entry) => entry.confirmation === 'confirmed')).toBe(true);
    expect(catalogue.satellites.every((entry) => !('physical' in entry) && !('orbit' in entry))).toBe(true);
  });

  it('keeps unnamed and multiple historical designations without collapsing identities', () => {
    const themisto = catalogue.satellites.find((entry) => entry.iauName === 'Themisto')!;
    expect(themisto.designations).toEqual(['S/1975 J1', 'S/2000 J1']);
    const makemake = catalogue.satellites.find((entry) => entry.parentId === 'makemake')!;
    expect(makemake.iauName).toBeNull();
    expect(makemake.designations).toEqual(['S/2015 (136472) 1']);
    expect(makemake.id).toBe('makemake-s-2015-136472-1');
    expect(
      catalogue.satellites
        .filter((entry) => entry.parentId === 'pluto')
        .every((entry) => entry.evidence.length === 2),
    ).toBe(true);
  });

  it('fails on changed raw bytes, missing sources, duplicate files and a misleading snapshot date', () => {
    expect(() =>
      verifySatelliteSources(manifest, {
        ...bytes,
        'jpl-discovery.html': new TextEncoder().encode('changed'),
      }),
    ).toThrow('checksum');
    const missing = { ...bytes };
    delete missing['nasa-moon.html'];
    expect(() => verifySatelliteSources(manifest, missing)).toThrow('missing source bytes');
    const duplicate = structuredClone(manifest);
    duplicate.sources.push(duplicate.sources[0]!);
    expect(() => verifySatelliteSources(duplicate, bytes)).toThrow('duplicate source');
    const wrongDate = structuredClone(manifest);
    wrongDate.snapshotDate = '2026-10-29';
    expect(() => verifySatelliteSources(wrongDate, bytes)).toThrow('source date differs');
  });

  it('rejects changed layouts, row loss, incorrect totals and host/designation mismatches', () => {
    const html = files['jpl-discovery']!;
    expect(() => parseDiscovery(html.replace('sat-discovery table', 'different table'))).toThrow(
      'exactly one',
    );
    expect(() =>
      parseDiscovery(html.replace(/<tr>\s*<td class="text-right">I<\/td>[\s\S]*?<\/tr>/u, '')),
    ).toThrow('count mismatch mars');
    expect(() => parseDiscovery(html.replace('A total of 460', 'A total of 461'))).toThrow('total/row');
    expect(() => parseDiscovery(html.replace('S/1979 J2', 'S/1979 S2'))).toThrow('unsupported provisional');
    expect(() => parseDiscovery(html.replace('officially recognized by the', 'unconfirmed by the'))).toThrow(
      'confirmation policy',
    );
  });

  it('filters explicitly unconfirmed records and fails closed on unknown confirmation or missing API rows', () => {
    const changed = structuredClone(api);
    const row = changed.data.find((entry) => entry.sat['pdes'] === '136472')!;
    row.sat['confirmed'] = 'N';
    expect(parseSmallBodySatellites(changed).excludedUnconfirmed).toBe(1);
    expect(parseSmallBodySatellites(changed).entries).toHaveLength(8);
    row.sat['confirmed'] = 'candidate';
    expect(() => parseSmallBodySatellites(changed)).toThrow();
    changed.data.pop();
    expect(() => parseSmallBodySatellites(changed)).toThrow('count/row');
  });

  it('checks both Pluto providers, detects duplicate rows and never infers a dwarf zero from absent API data', () => {
    const changed = structuredClone(api);
    const pluto = changed.data.find((entry) => entry.sat['pdes'] === '134340')!;
    pluto.sat['iau_name'] = 'Wrong name';
    expect(() =>
      buildSatelliteCatalogue(manifest, { ...files, 'jpl-small-body': JSON.stringify(changed) }, links),
    ).toThrow('Pluto cross-source');
    const missing = structuredClone(api);
    missing.data = missing.data.filter((entry) => entry.sat['pdes'] !== '136199');
    missing.count = String(missing.data.length);
    expect(() =>
      buildSatelliteCatalogue(manifest, { ...files, 'jpl-small-body': JSON.stringify(missing) }, links),
    ).toThrow('missing confirmed dwarf rows eris');
    const duplicate = structuredClone(api);
    duplicate.data.push(duplicate.data.find((entry) => entry.sat['pdes'] === '136199')!);
    duplicate.count = String(duplicate.data.length);
    expect(() =>
      buildSatelliteCatalogue(manifest, { ...files, 'jpl-small-body': JSON.stringify(duplicate) }, links),
    ).toThrow('duplicate small-body');
  });

  it('requires explicit zero/one assertions and detects contradiction with a confirmed Ceres satellite', () => {
    expect(() =>
      buildSatelliteCatalogue(
        manifest,
        {
          ...files,
          'nasa-ceres': files['nasa-ceres']!.replace('Ceres does not have any moons.', 'No statement.'),
        },
        links,
      ),
    ).toThrow('completeness assertion missing nasa-ceres');
    const changed = structuredClone(api);
    const row = structuredClone(changed.data.find((entry) => entry.sat['pdes'] === '136199')!);
    row.sat['pdes'] = '1';
    changed.data.push(row);
    changed.count = String(changed.data.length);
    expect(() =>
      buildSatelliteCatalogue(manifest, { ...files, 'jpl-small-body': JSON.stringify(changed) }, links),
    ).toThrow('Ceres zero conflicts');
  });

  it('preserves the ID and old aliases when an unnamed satellite gains a number and name', () => {
    const previous = structuredClone(catalogue);
    const old = previous.satellites.find((entry) => entry.parentId === 'makemake')!;
    const source = { ...old, iauNumber: 1, iauName: 'Future official name' };
    const [next] = assignSatelliteIdentities([source], links, previous);
    expect(next!.id).toBe(old.id);
    expect(next!.aliases).toContain('S/2015 (136472) 1');
    const after = structuredClone(previous);
    after.satellites[after.satellites.findIndex((entry) => entry.id === old.id)] = next!;
    expect(diffSatelliteCatalogues(previous, after)).toMatchObject({
      added: [],
      removed: [],
      renamed: [{ id: old.id, before: null, after: 'Future official name' }],
    });
    expect(diffSatelliteCatalogues(previous, after).updatedIdentifiers).toEqual([
      {
        id: old.id,
        before: { iauNumber: null, designations: old.designations },
        after: { iauNumber: 1, designations: old.designations },
      },
    ]);
  });

  it('rejects ambiguous historical identity merges instead of redirecting an existing ID', () => {
    const first = catalogue.satellites.find((entry) => entry.iauName === 'Thebe')!;
    const second = catalogue.satellites.find((entry) => entry.iauName === 'Adrastea')!;
    expect(() =>
      assignSatelliteIdentities([{ ...first, designations: second.designations }], links, catalogue),
    ).toThrow('conflicting historical identities');
  });

  it('reports additions/removals and rejects duplicate IDs, duplicate identities and orphan evidence', () => {
    const after = structuredClone(catalogue);
    const removed = after.satellites.pop()!;
    after.hosts.find((host) => host.id === removed.parentId)!.count--;
    expect(diffSatelliteCatalogues(catalogue, after).removed).toEqual([removed.id]);
    expect(diffSatelliteCatalogues(after, catalogue).added).toEqual([removed.id]);
    const duplicate = structuredClone(catalogue);
    duplicate.satellites.push(duplicate.satellites[0]!);
    expect(satelliteCatalogueSchema.safeParse(duplicate).success).toBe(false);
    const duplicateKey = structuredClone(catalogue);
    duplicateKey.satellites.push({ ...duplicateKey.satellites[0]!, id: 'different-id' });
    expect(satelliteCatalogueSchema.safeParse(duplicateKey).success).toBe(false);
    const missingSource = structuredClone(catalogue);
    missingSource.sources.shift();
    expect(satelliteCatalogueSchema.safeParse(missingSource).success).toBe(false);
    const missingHost = structuredClone(catalogue);
    missingHost.hosts = missingHost.hosts.filter((host) => host.id !== 'jupiter');
    expect(satelliteCatalogueSchema.safeParse(missingHost).success).toBe(false);
    const missingZeroHost = structuredClone(catalogue);
    missingZeroHost.hosts = missingZeroHost.hosts.filter((host) => host.id !== 'mercury');
    expect(satelliteCatalogueSchema.safeParse(missingZeroHost).success).toBe(false);
  });

  it('does not accept a host count that drifts from the same snapshot or speculative states/parameters', () => {
    const wrongCount = structuredClone(catalogue);
    wrongCount.hosts[0]!.count++;
    expect(satelliteCatalogueSchema.safeParse(wrongCount).success).toBe(false);
    const unknown = structuredClone(catalogue);
    Object.assign(unknown.satellites[0]!, { confirmation: 'candidate', radiusKm: 5 });
    expect(satelliteCatalogueSchema.safeParse(unknown).success).toBe(false);
    expect(romanNumber('XLIV')).toBe(44);
    expect(() => romanNumber('IIII')).toThrow('Roman number');
  });

  it('supports sourced small-body classifications without relabelling dwarf planets as asteroids', () => {
    const body = structuredClone(active.find((entry) => entry.id === 'earth')!);
    body.id = 'ceres';
    body.kind = 'dwarf_planet';
    body.classification = { groups: ['main_belt'] };
    expect(celestialBodySchema.safeParse(body).success).toBe(false);
    body.provenance.push({
      field: 'classification.groups',
      source: 'NASA Ceres Facts',
      sourceUrl: 'https://science.nasa.gov/dwarf-planets/ceres/facts/',
      retrievedAt: '2026-10-28',
    });
    expect(celestialBodySchema.parse(body).kind).toBe('dwarf_planet');
    body.kind = 'small_body';
    body.classification.groups = ['near_earth', 'trojan'];
    expect(celestialBodySchema.safeParse(body).success).toBe(true);
    body.classification.groups = ['trojan', 'trojan'];
    expect(celestialBodySchema.safeParse(body).success).toBe(false);
    body.kind = 'planet';
    body.classification.groups = ['main_belt'];
    expect(celestialBodySchema.safeParse(body).success).toBe(false);
  });
});
