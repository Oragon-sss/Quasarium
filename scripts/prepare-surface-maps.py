"""Mechanical resize/format pipeline; no invented geography or color grading.

Run with Python + Pillow. Downloads are pinned to published primary products.
Originals stay in assets/source (ZIP backup, not Git); WebP derivatives ship.

REDUCED products (P3, 2026-11-17) are multi-hundred-megabyte mosaics. By the
owner's decision only a 4096 px JPEG master is kept in assets/source; the
original's URL, byte size and SHA-256 are pinned in surface-provenance.json.
Recreate a master with --cache DIR holding the downloaded original.
"""
import csv
import argparse
import hashlib
import json
from pathlib import Path
from datetime import date
from urllib.request import urlopen
from PIL import Image

# The pinned Europa product has 192.7 Mpx; retain a finite safety limit.
Image.MAX_IMAGE_PIXELS = 400_000_000

ROOT = Path(__file__).resolve().parent.parent
SOURCES = [
    ("earth-clouds", "https://eoimages.gsfc.nasa.gov/images/imagerecords/57000/57747/cloud_combined_2048.jpg", "https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/", "NASA Goddard Space Flight Center", "Reto Stockli; Robert Simmon; MODIS teams", "NASA-media-guidelines", "Blue Marble 2002 historical cloud composite; two visible days plus thermal infrared polar fill; brightness used as illustrative opacity, not measured cloud height or live weather"),
    ("sun", "https://svs.gsfc.nasa.gov/vis/a000000/a003800/a003851/solarSphere304A.0200.jpg", "https://svs.gsfc.nasa.gov/3851/", "NASA/Goddard Space Flight Center Scientific Visualization Studio; STEREO; SDO", "Tom Bridgman; Michael Starobin; Victoria Weeks", "NASA-media-guidelines", "2011 STEREO EUVI and SDO AIA 304 angstrom EUV composite; false colour chromosphere; cylindrical equidistant; source fills polar gaps from preceding time step; visualization not scientific analysis or visible-light photosphere; static historical frame"),
    ("europa", "https://planetarymaps.usgs.gov/mosaic/Europa_Voyager_GalileoSSI_global_mosaic_500m.tif", "https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m", "USGS / NASA Voyager and Galileo", "Tammy Becker; Archinal; Colvin; Davies; Gitlin; Kirk; Weller", "USGS-no-use-constraints", "Monochrome normalized Voyager-Galileo mosaic; uneven coverage; south of -83 degrees missing; no invented fill"),
    ("titan", "https://planetarymaps.usgs.gov/mosaic/Titan_ISS_P19658_Mosaic_Global_4km.tif", "https://astrogeology.usgs.gov/search/map/titan_cassini_iss_global_mosaic_4005m", "NASA/JPL-Caltech/SSI; USGS", "Cassini ISS Team", "USGS-cite-authors", "2015 mosaic; observations through 2014-04-07; 938 nm infrared surface albedo; 3-5 percent coverage gap preserved; not visible clouds or radar"),
    ("earth", "https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/january/world.200401.3x5400x2700.jpg", "https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/", "NASA Earth Observatory", "Reto Stockli", "NASA-media-guidelines", "MODIS January 2004; cloud-free composite; ocean fill; not live weather"),
    ("moon", "https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_4k.tif", "https://svs.gsfc.nasa.gov/4720/", "NASA SVS / LROC / LOLA", "Ernie Wright; LROC ASU; LOLA", "NASA-media-guidelines", "2019 CGI derivative; polar albedo fill and inpainting by source; aesthetic not scientific analysis"),
    ("jupiter", "https://archive.stsci.edu/missions/hlsp/opal/cycle31/jupiter/hlsp_opal_hst_wfc3-uvis_jupiter-2024c_f395n-f467m-f658n_v1_globalmap.tif", "https://archive.stsci.edu/hlsp/opal/opal-jupiter-cycle-31", "NASA/ESA HST; OPAL; STScI/AURA", "Amy Simon and OPAL team", "CC-BY-4.0", "November 2024; atmospheric mosaic; F395N/F467M/F658N preview; not solid surface"),
    ("saturn", "https://archive.stsci.edu/missions/hlsp/opal/cycle32/saturn/hlsp_opal_hst_wfc3-uvis_saturn-2025a_f395n-f502n-f631n_v1_globalmap.tif", "https://archive.stsci.edu/hlsp/opal/opal-saturn-cycle-32", "NASA/ESA HST; OPAL; STScI/AURA", "Amy Simon and OPAL team", "CC-BY-4.0", "August 2025; atmospheric mosaic; F395N/F502N/F631N preview; unobserved pixels preserved"),
]

USGS = "https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/"
USGS_PAGE = "https://astrogeology.usgs.gov/search/map/"
# body, original url, landing page, org, author, licence, notes, colour handling
REDUCED = [
    ("mars", "https://upload.wikimedia.org/wikipedia/commons/1/1f/Mars_Viking_MDIM21_ClrMosaic_1km.jpg", USGS_PAGE + "mars_viking_colorized_global_mosaic_232m", "USGS / NASA Ames / NASA Viking", "USGS Astrogeology; NASA Ames; Wikimedia Commons 1 km reduction", "Public domain", "Viking MDIM 2.1 colorized global mosaic; 1 km/px Commons reduction of the USGS 232 m product; colour from Viking orbiter filters, not a single photograph; season and dust state mixed", "color"),
    ("mercury", USGS + "Mercury_MESSENGER_MDIS_Basemap_EnhancedColor_Mosaic_Global_665m.tif", USGS_PAGE + "mercury_messenger_global_mosaic_enhanced_color_665m", "USGS / NASA / JHUAPL / Carnegie MESSENGER", "MESSENGER MDIS team; USGS Astrogeology", "USGS-cite-authors", "MESSENGER MDIS enhanced-colour basemap reduced to luminance; enhanced false colours removed because Mercury looks nearly grey to the eye", "luma"),
    ("io", USGS + "Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif", USGS_PAGE + "io_galileo_ssi_voyager_global_mosaic_color_merge_1km", "USGS / NASA Galileo and Voyager", "USGS Astrogeology; Galileo SSI and Voyager imaging teams", "USGS-cite-authors", "Galileo SSI and Voyager colour-merged global mosaic; colour approximates visible appearance; uneven resolution", "color"),
    ("ganymede", USGS + "Ganymede_Voyager_GalileoSSI_global_mosaic_1km.tif", USGS_PAGE + "ganymede_voyager_galileo_ssi_global_mosaic_1km", "USGS / NASA Voyager and Galileo", "USGS Astrogeology; Voyager and Galileo SSI teams", "USGS-cite-authors", "Monochrome Voyager-Galileo global mosaic; uneven coverage", "mono"),
    ("callisto", USGS + "Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif", USGS_PAGE + "callisto_voyager_galileo_ssi_global_mosaic_1km", "USGS / NASA Voyager and Galileo", "USGS Astrogeology; Voyager and Galileo SSI teams", "USGS-cite-authors", "Monochrome Voyager-Galileo global mosaic; uneven coverage", "mono"),
    ("enceladus", USGS + "Enceladus_Cassini_mosaic_global_110m.tif", USGS_PAGE + "enceladus_cassini_iss_global_mosaic_110m", "USGS / NASA/JPL-Caltech/SSI Cassini", "Cassini ISS team; USGS Astrogeology", "USGS-cite-authors", "Monochrome Cassini ISS global mosaic", "mono"),
    ("tethys", USGS + "Tethys_Cassini_mosaic_global_293m.tif", USGS_PAGE + "tethys_cassini_iss_global_mosaic_293m", "USGS / NASA/JPL-Caltech/SSI Cassini", "Cassini ISS team; USGS Astrogeology", "USGS-cite-authors", "Monochrome Cassini ISS global mosaic", "mono"),
    ("dione", USGS + "Dione_Cassini_Voyager_mosaic_global_154m.tif", USGS_PAGE + "dione_cassini_voyager_global_mosaic_154m", "USGS / NASA Cassini and Voyager", "Cassini ISS and Voyager teams; USGS Astrogeology", "USGS-cite-authors", "Monochrome Cassini-Voyager global mosaic", "mono"),
    # Rhea: the Voyager-only 833 m product covers scattered patches and the
    # published file is truncated; Rhea stays a disclosed procedural model.
    ("iapetus", USGS + "Iapetus_Cassini_Voyager_mosaic_global_783m.tif", USGS_PAGE + "iapetus_cassini_voyager_global_mosaic_803m", "USGS / NASA Cassini and Voyager", "Cassini ISS and Voyager teams; USGS Astrogeology", "USGS-cite-authors", "Monochrome Cassini-Voyager global mosaic; Voyager fills the poles; brightness normalised by the source, so the real dark/bright hemisphere contrast is not shown", "mono"),
    ("triton", USGS + "Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif", USGS_PAGE + "triton_voyager_2_global_color_mosaic_600m", "USGS / NASA Voyager 2", "Voyager 2 imaging team; USGS Astrogeology", "USGS-cite-authors", "Voyager 2 colour mosaic; unobserved hemisphere filled by the source product", "color"),
    ("pluto", USGS + "Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif", USGS_PAGE + "pluto_new_horizons_lorri_mvic_global_mosaic_300m", "USGS / NASA / JHUAPL / SwRI New Horizons", "New Horizons team; USGS Astrogeology", "USGS-cite-authors", "New Horizons LORRI/MVIC global mosaic 2017; southern latitudes unobserved during the 2015 flyby", "auto"),
    ("pluto-iau-1", USGS + "Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif", USGS_PAGE + "charon_new_horizons_lorri_mvic_global_mosaic_300m", "USGS / NASA / JHUAPL / SwRI New Horizons", "New Horizons team; USGS Astrogeology", "USGS-cite-authors", "New Horizons LORRI/MVIC global mosaic 2017; southern latitudes unobserved", "auto"),
    ("phobos", USGS + "Phobos_Viking_Mosaic_40ppd_DLRcontrol.tif", USGS_PAGE + "phobos_viking_global_mosaic_40ppd", "USGS / DLR / NASA Viking", "DLR; USGS Astrogeology; Viking orbiter team", "USGS-cite-authors", "Monochrome Viking global mosaic of an irregular moon mapped onto a sphere", "mono"),
]


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as stream:
        for chunk in iter(lambda: stream.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def geotiff_mapping(source):
    """Central meridian and north-up check where GeoTIFF keys exist."""
    tags = getattr(source, "tag_v2", None)
    if not tags or 34735 not in tags:
        return None
    keys = tags[34735]
    doubles = tags.get(34736, ())
    tiepoint = tags.get(33922)
    central = None
    for i in range(4, len(keys) - 3, 4):
        if keys[i] == 3088 and keys[i + 1] == 34736:
            central = doubles[keys[i + 3]]
    return {"projection": "equirectangular (GeoTIFF)", "central_meridian_degrees": central,
            "north_up": bool(tiepoint and tiepoint[4] > 0), "mirrored": False}


def to_eight_bit(image):
    if image.mode in ("RGB", "L"):
        return image
    if image.mode in ("I;16", "I;16B", "I", "F"):
        lo, hi = image.getextrema()
        scale = 255.0 / max(hi - lo, 1)
        return image.point(lambda v: (v - lo) * scale).convert("L")
    return image.convert("RGB")


def is_grey(image):
    small = image.resize((256, 128))
    return all(max(px) - min(px) <= 3 for px in small.getdata())


def build_reduced_master(body, url, mode, cache):
    master = ROOT / "assets/source/surfaces" / f"{body}-master.jpg"
    if master.exists():
        return master, None
    if not cache:
        raise SystemExit(f"{body}: master missing; pass --cache with the downloaded original")
    original = Path(cache) / (body + Path(url).suffix)
    if not original.exists():
        raise SystemExit(f"{body}: original not in cache: {original}")
    with Image.open(original) as source:
        mapping = geotiff_mapping(source) if original.suffix == ".tif" else None
        size = source.size
        if abs(size[0] / size[1] - 2) > 0.02:
            raise ValueError(f"{body}: unexpected whole-globe aspect {size}")
        if original.suffix == ".jpg":
            source.draft("RGB", (8192, 4096))
        image = to_eight_bit(source)
        factor = max(1, image.width // 8192)
        if factor > 1:
            image = image.reduce(factor)
        width = min(4096, image.width)
        image = image.resize((width, width // 2), Image.Resampling.LANCZOS)
    if mode == "luma" or mode == "mono" or (mode == "auto" and image.mode == "RGB" and is_grey(image)):
        image = image.convert("L")
    master.parent.mkdir(parents=True, exist_ok=True)
    image.save(master, "JPEG", quality=95, optimize=True)
    return master, {"original_url": url, "original_bytes": original.stat().st_size,
                    "original_sha256": sha256_file(original), "original_size": list(size),
                    "mapping": mapping, "colour": mode, "master_mode": image.mode}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--offline', action='store_true', help='Use only already downloaded originals')
    parser.add_argument('--body', choices=[item[0] for item in SOURCES + REDUCED], help='Update one body without rewriting other assets or their provenance')
    parser.add_argument('--cache', help='Directory holding downloaded originals of REDUCED products')
    args = parser.parse_args()
    registry = ROOT / "assets/licenses/asset-registry.csv"
    with registry.open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream)
        columns = reader.fieldnames
        rows = list(reader)
    provenance_path = ROOT / "assets/licenses/surface-provenance.json"
    provenance = json.loads(provenance_path.read_text(encoding="utf-8")) if provenance_path.exists() else []
    verified = date.today().isoformat()
    for body, url, page, org, author, license_name, notes in SOURCES:
        if args.body and body != args.body:
            continue
        original = ROOT / "assets/source/surfaces" / (body + Path(url).suffix)
        original.parent.mkdir(parents=True, exist_ok=True)
        if not original.exists():
            if args.offline:
                print(f"SKIP {body}: source not available locally", flush=True)
                continue
            with urlopen(url, timeout=90) as response:
                original.write_bytes(response.read())
        with Image.open(original) as source:
            projection = None
            if body in ('europa', 'titan'):
                expected = {'europa': (19631, 9816), 'titan': (4040, 2020)}[body]
                if source.size != expected or source.mode != 'L':
                    raise ValueError(f'{body}: pinned 8-bit monochrome product differs: {source.size}, {source.mode}')
                # GeoTIFF projected X increases eastward, Y decreases down rows.
                # Positive-West metadata does NOT mean the raster needs mirroring.
                keys = source.tag_v2[34735]
                doubles = source.tag_v2[34736]
                central = next(keys[i+3] for i in range(4, len(keys)-3, 4) if keys[i] == 3088)
                if doubles[central] != 180 or source.tag_v2[33922][4] <= 0:
                    raise ValueError(f'{body}: unexpected central meridian or north-up tiepoint')
                projection = {'projection': 'equirectangular', 'latitude_type': 'planetocentric', 'longitude_direction': 'positive-west', 'central_meridian_degrees': 180, 'raster_order': 'west-to-east; north-to-south', 'mirrored': False, 'color': '8-bit monochrome expanded to equal RGB channels'}
            image = source.convert("RGB")
            # Projection must be a whole 360 x 180 globe; don't stretch arbitrary photos.
            if abs(image.width / image.height - 2) > 0.02:
                raise ValueError(f"{body}: unexpected whole-globe aspect {image.size}")
            retrieved = next((row["retrieved_at"] for row in rows if row["object_id"] == body), verified)
            rows = [row for row in rows if row["object_id"] != body]
            provenance = [item for item in provenance if item["body"] != body]
            for tier, target in [("low", 1024), ("medium", 2048), ("high", 4096)]:
                width = min(target, image.width)  # never invent higher source resolution
                output = ROOT / f"public/assets/surfaces/{body}-{tier}.webp"
                output.parent.mkdir(parents=True, exist_ok=True)
                image.resize((width, width // 2), Image.Resampling.LANCZOS).save(output, "WEBP", quality=90, method=6)
                rows.append(dict(zip(columns, [f"surface-{body}-{tier}", output.relative_to(ROOT).as_posix(), page, org, author, "Credit retained; no endorsement", license_name, "allowed", "yes", "yes", retrieved, verified, body, notes + "; resize and WebP conversion only"])))
                provenance.append({"body": body, "tier": tier, "file": output.relative_to(ROOT).as_posix(), "width": width, "height": width // 2, "bytes": output.stat().st_size, "sha256": hashlib.sha256(output.read_bytes()).hexdigest(), "source_url": url, "source_sha256": hashlib.sha256(original.read_bytes()).hexdigest(), "source_size": image.size})
                if projection:
                    provenance[-1]['source_mapping'] = projection
                print(body, tier, width, output.stat().st_size, flush=True)
    for body, url, page, org, author, license_name, notes, mode in REDUCED:
        if args.body and body != args.body:
            continue
        master, original_info = build_reduced_master(body, url, mode, args.cache)
        previous = next((item for item in provenance if item["body"] == body and "original_sha256" in item), None)
        if original_info is None:
            if previous is None:
                raise SystemExit(f"{body}: master exists but original provenance is missing")
            original_info = {k: previous[k] for k in ("original_url", "original_bytes", "original_sha256", "original_size", "mapping", "colour", "master_mode")}
        retrieved = next((row["retrieved_at"] for row in rows if row["object_id"] == body), verified)
        rows = [row for row in rows if row["object_id"] != body]
        provenance = [item for item in provenance if item["body"] != body]
        with Image.open(master) as reduced_master:
            image = reduced_master.convert("RGB")
        for tier, target in [("low", 1024), ("medium", 2048), ("high", 4096)]:
            width = min(target, image.width)
            output = ROOT / f"public/assets/surfaces/{body}-{tier}.webp"
            image.resize((width, width // 2), Image.Resampling.LANCZOS).save(output, "WEBP", quality=90, method=6)
            rows.append(dict(zip(columns, [f"surface-{body}-{tier}", output.relative_to(ROOT).as_posix(), page, org, author, "Credit retained; no endorsement", license_name, "allowed", "yes", "yes", retrieved, verified, body, notes + "; reduced 4096 px master; resize and WebP conversion only"])))
            provenance.append({"body": body, "tier": tier, "file": output.relative_to(ROOT).as_posix(), "width": width, "height": width // 2, "bytes": output.stat().st_size, "sha256": hashlib.sha256(output.read_bytes()).hexdigest(), "source_url": original_info["original_url"], "source_sha256": sha256_file(master), "source_size": list(image.size), "master": master.relative_to(ROOT).as_posix(), **original_info})
            print(body, tier, width, output.stat().st_size, flush=True)
    with registry.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=columns, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    (ROOT / "assets/licenses/surface-provenance.json").write_text(json.dumps(provenance, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
