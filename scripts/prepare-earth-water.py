"""Rasterize Natural Earth land/lakes into a rendering mask, not an albedo map.

Pillow + standard library only. Reads pinned local ZIPs without extraction.
SHP Polygon exterior rings are clockwise, holes counter-clockwise (WGS84 XY).
Original archives stay in assets/source for full checkpoints, outside Git.
"""
import csv
import hashlib
import json
import struct
import zipfile
from datetime import date
from pathlib import Path
from urllib.request import urlopen
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE_DIR = ROOT / 'assets/source/water'
SOURCES = {
    'land': 'https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_land.zip',
    'lakes': 'https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_lakes.zip',
}


def rings(path):
    with zipfile.ZipFile(path) as archive:
        prj = archive.read(next(n for n in archive.namelist() if n.endswith('.prj'))).decode()
        if 'GEOGCS' not in prj or 'WGS_1984' not in prj:
            raise ValueError('Expected unprojected WGS84')
        data = archive.read(next(n for n in archive.namelist() if n.endswith('.shp')))
    if struct.unpack_from('>i', data, 0)[0] != 9994 or struct.unpack_from('<i', data, 32)[0] != 5:
        raise ValueError('Expected SHP Polygon')
    offset = 100
    while offset < len(data):
        size = struct.unpack_from('>i', data, offset + 4)[0] * 2
        record = data[offset + 8:offset + 8 + size]
        offset += 8 + size
        shape = struct.unpack_from('<i', record)[0]
        if shape == 0:
            continue
        if shape != 5:
            raise ValueError('Unexpected non-polygon record')
        parts, points = struct.unpack_from('<ii', record, 36)
        indices = list(struct.unpack_from(f'<{parts}i', record, 44)) + [points]
        xy = list(struct.iter_unpack('<dd', record[44 + parts * 4:]))
        if len(xy) != points:
            raise ValueError('SHP point count mismatch')
        for start, end in zip(indices, indices[1:]):
            ring = xy[start:end]
            area = sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(ring, ring[1:]))
            yield ring, area < 0


def main():
    SOURCE_DIR.mkdir(parents=True, exist_ok=True)
    sources = []
    mask = Image.new('L', (4096, 2048), 255)
    draw = ImageDraw.Draw(mask)
    for layer, url in SOURCES.items():
        path = SOURCE_DIR / f'ne_10m_{layer}.zip'
        if not path.exists():
            with urlopen(url, timeout=90) as response:
                path.write_bytes(response.read())
        # Exterior land removes water; lake exteriors restore it. Island holes
        # retain land. No coastline is inferred from dark or green imagery.
        count = 0
        for ring, exterior in rings(path):
            pixels = [((lon + 180) / 360 * mask.width, (90 - lat) / 180 * mask.height) for lon, lat in ring]
            color = (0 if exterior else 255) if layer == 'land' else (255 if exterior else 0)
            draw.polygon(pixels, fill=color)
            count += 1
        sources.append({'url': url, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(), 'rings': count})
    # Large, well-interior locations: also detect inverted winding or projection.
    probes = [('Caspian', 51, 42, True), ('Persian Gulf', 52, 26, True),
              ('Baltic', 19, 57, True), ('Mediterranean', 18, 35, True),
              ('Pacific', -150, 5, True), ('Africa', 20, 10, False), ('Siberia', 100, 60, False)]
    for name, lon, lat, water in probes:
        value = mask.getpixel((int((lon + 180) / 360 * mask.width), int((90 - lat) / 180 * mask.height)))
        if (value > 127) != water:
            raise ValueError(f'Geography probe failed: {name}={value}')
    registry = ROOT / 'assets/licenses/asset-registry.csv'
    with registry.open(encoding='utf8', newline='') as stream:
        reader = csv.DictReader(stream)
        columns, rows = reader.fieldnames, list(reader)
    rows = [r for r in rows if not r['asset_id'].startswith('surface-earth-water-')]
    provenance_path = ROOT / 'assets/licenses/surface-provenance.json'
    provenance = [p for p in json.loads(provenance_path.read_text()) if p['body'] != 'earth-water']
    for tier, width in [('low', 1024), ('medium', 2048), ('high', 4096)]:
        output = ROOT / f'public/assets/surfaces/earth-water-{tier}.webp'
        mask.resize((width, width // 2), Image.Resampling.LANCZOS).save(output, 'WEBP', lossless=True, method=6)
        now = date.today().isoformat()
        values = [f'surface-earth-water-{tier}', output.relative_to(ROOT).as_posix(),
                  'https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/',
                  'Natural Earth / NACIS', 'Natural Earth contributors', 'Made with Natural Earth',
                  'Public domain', 'allowed', 'yes', 'yes', now, now, 'earth-water',
                  'Generalized 1:10 million WGS84 land and lakes rasterized to water reflectance mask; not current coast/ice/bathymetry; source ZIP hashes in provenance; linear non-colour mask; lossless WebP']
        rows.append(dict(zip(columns, values)))
        provenance.append({'body': 'earth-water', 'tier': tier, 'file': output.relative_to(ROOT).as_posix(),
                           'width': width, 'height': width // 2, 'bytes': output.stat().st_size,
                           'sha256': hashlib.sha256(output.read_bytes()).hexdigest(),
                           'source_url': SOURCES['land'], 'source_sha256': sources[0]['sha256'],
                           'sources': sources, 'processing': 'WGS84 polygon rasterization: ocean minus land plus lakes; grayscale coverage, no sRGB transform',
                           'geography_probes': [p[0] for p in probes]})
        print(tier, output.stat().st_size, flush=True)
    with registry.open('w', encoding='utf8', newline='') as stream:
        writer = csv.DictWriter(stream, fieldnames=columns, lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)
    provenance_path.write_text(json.dumps(provenance, indent=2) + '\n', encoding='utf8')


if __name__ == '__main__':
    main()
