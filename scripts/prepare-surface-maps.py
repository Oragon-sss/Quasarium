"""Mechanical resize/format pipeline; no invented geography or color grading.

Run with Python + Pillow. Downloads are pinned to published primary products.
Originals stay in assets/source (ZIP backup, not Git); WebP derivatives ship.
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
Image.MAX_IMAGE_PIXELS = 220_000_000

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

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--offline', action='store_true', help='Use only already downloaded originals')
    parser.add_argument('--body', choices=[item[0] for item in SOURCES], help='Update one body without rewriting other assets or their provenance')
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
            retrieved = next((row["retrieved_at"] for row in rows if row["asset_id"].startswith(f"surface-{body}-")), verified)
            rows = [row for row in rows if not row["asset_id"].startswith(f"surface-{body}-")]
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
    with registry.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=columns, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    (ROOT / "assets/licenses/surface-provenance.json").write_text(json.dumps(provenance, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
