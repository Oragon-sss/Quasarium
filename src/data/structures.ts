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

/**
 * Outer regions (F1/F3/F4 first pass, 2026-11-17). Region bounds as NASA
 * Science states them; pinned text in data/raw-snapshots/p1-03-nasa-science-2026-11-17.
 */
export const OUTER_REGION_SOURCES = {
  kuiper: 'https://science.nasa.gov/solar-system/kuiper-belt/facts/',
  oort: 'https://science.nasa.gov/solar-system/oort-cloud/facts/',
  heliosphere: 'https://science.nasa.gov/mission/voyager/voyager-2/',
} as const;
/** "inner edge begins at the orbit of Neptune, at about 30 AU"; main region "ends around 50 AU". */
export const KUIPER_REGION = {
  innerAU: 30,
  outerAU: 50,
  classicalInnerAU: 40,
  source: OUTER_REGION_SOURCES.kuiper,
} as const;
/** "occupies space at a distance between 5,000 and 100,000 astronomical units". */
export const OORT_REGION = { innerAU: 5000, outerAU: 100000, source: OUTER_REGION_SOURCES.oort } as const;
/**
 * Voyager 2 was 116.167 AU from Earth on 2017-11-05 and entered interstellar
 * space on 2018-12-10. The drawn sphere uses 120 AU as a schematic radius;
 * the real heliosphere is not a sphere and its size changes with solar activity.
 */
export const HELIOSPHERE = {
  voyager2DistanceAU: 116.167,
  schematicRadiusAU: 120,
  source: OUTER_REGION_SOURCES.heliosphere,
} as const;
