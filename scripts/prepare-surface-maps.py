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

ROOT = Path(__file__).resolve().parent.parent
SOURCES = [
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
                print(body, tier, width, output.stat().st_size, flush=True)
    with registry.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=columns, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    (ROOT / "assets/licenses/surface-provenance.json").write_text(json.dumps(provenance, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
