/** Kilometres from the planet centre; retrieved 2026-10-28. Not a photometric model. */
export const STRUCTURE_SOURCES = {
  jupiter: 'https://planetarynames.wr.usgs.gov/Page/Rings',
  neptune: 'https://pds-rings.seti.org/neptune/neptune_rings_table.html',
  belt: 'https://science.nasa.gov/mission/dawn/faq/',
} as const;
export const jupiterRingBands = [
  { name: 'Halo', innerKm: 100000, outerKm: 122800 },
  { name: 'Main', innerKm: 122800, outerKm: 129200 },
  { name: 'Gossamer', innerKm: 129200, outerKm: 214200 },
] as const;
export const neptuneRingBands = [
  { name: 'Galle', radiusKm: 42000, widthKm: 2000, widthKind: 'approximate' },
  { name: 'Le Verrier', radiusKm: 53200, widthKm: 100, widthKind: 'upper-bound' },
  { name: 'Lassell', radiusKm: 55200, widthKm: 4000, widthKind: 'approximate' },
  { name: 'Arago', radiusKm: 57200, widthKm: null, widthKind: 'unspecified' },
  { name: 'Galatea co-orbital dust', radiusKm: 61953, widthKm: null, widthKind: 'unspecified' },
  { name: 'Adams', radiusKm: 62933, widthKm: 15, widthKind: 'approximate' },
] as const;
// Dawn FAQ's example region, NOT a strict orbit-class boundary or observed census.
export const BELT_REGION = { innerAU: 2.2, outerAU: 3.2, source: STRUCTURE_SOURCES.belt } as const;
