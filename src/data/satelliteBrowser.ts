import snapshot from '../../data/catalogues/satellites-2026-10-28.json';
import type { SatelliteCatalogue, SatelliteEntry } from './schema/satelliteCatalogue';

/** Generated, dated identity catalogue; validated with exact source hashes by check:satellites. */
export const satelliteSnapshot = snapshot as SatelliteCatalogue;
export const SATELLITE_PAGE_SIZE = 25;
export type SatelliteAvailability = 'all' | 'model' | 'catalogue';
const collator = new Intl.Collator('en', { numeric: true });
const key = (value: string) =>
  value.normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/\s+/g, '');
export function satelliteLabel(row: SatelliteEntry): string {
  return row.iauName ?? row.designations[0]!;
}
export function browseSatellites(
  options: {
    host: string;
    query: string;
    availability: SatelliteAvailability;
    page: number;
  },
  activeIds: ReadonlySet<string>,
) {
  const needle = key(options.query);
  const host = satelliteSnapshot.hosts.some((host) => host.id === options.host) ? options.host : 'all';
  const rows = satelliteSnapshot.satellites
    .filter(
      (row) =>
        (host === 'all' || row.parentId === host) &&
        (options.availability === 'all' || activeIds.has(row.id) === (options.availability === 'model')) &&
        (!needle ||
          [row.id, row.iauName ?? '', ...row.aliases, ...row.designations].some((value) =>
            key(value).includes(needle),
          )),
    )
    .sort(
      (a, b) =>
        satelliteSnapshot.hosts.findIndex((host) => host.id === a.parentId) -
          satelliteSnapshot.hosts.findIndex((host) => host.id === b.parentId) ||
        (a.iauNumber ?? Infinity) - (b.iauNumber ?? Infinity) ||
        collator.compare(satelliteLabel(a), satelliteLabel(b)) ||
        a.id.localeCompare(b.id),
    );
  const pages = Math.max(1, Math.ceil(rows.length / SATELLITE_PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(options.page) || 1));
  return {
    total: rows.length,
    pages,
    page,
    rows: rows.slice((page - 1) * SATELLITE_PAGE_SIZE, page * SATELLITE_PAGE_SIZE),
  };
}
