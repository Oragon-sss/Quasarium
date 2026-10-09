"""Offline KTX2 comparison against decoded, accepted WebP maps.

Requires Pillow, NumPy and official KTX Software 4.4.2 (not installed by this script).
Candidates stay in ignored .sites-runtime: this does not alter published assets.
"""
import argparse
import hashlib
import json
import math
import subprocess
import time
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--ktx', required=True, type=Path)
    args = parser.parse_args()
    version = subprocess.check_output([str(args.ktx), '--version'], text=True).strip()
    if version != 'ktx version: v4.4.2':
        raise ValueError('Pinned KTX Software 4.4.2 required')
    runtime = ROOT / '.sites-runtime/ktx-pilot'
    runtime.mkdir(parents=True, exist_ok=True)
    results = []
    for body, tier in [('earth', 'medium'), ('europa', 'medium'), ('earth', 'high')]:
        reference = ROOT / f'public/assets/surfaces/{body}-{tier}.webp'
        image = Image.open(reference).convert('RGB')
        png = runtime / f'{body}-{tier}.png'
        image.save(png)
        original = np.asarray(image, dtype=np.float64)
        for codec, options in [
            ('etc1s', ['--encode', 'basis-lz', '--qlevel', '255', '--clevel', '2']),
            ('uastc', ['--encode', 'uastc', '--uastc-quality', '3', '--zstd', '18']),
        ]:
            output = runtime / f'{body}-{tier}-{codec}.ktx2'
            command = [str(args.ktx), 'create', '--format', 'R8G8B8_SRGB',
                       '--assign-tf', 'srgb', '--assign-primaries', 'bt709',
                       '--convert-texcoord-origin', 'bottom-left',
                       '--generate-mipmap', '--mipmap-filter', 'lanczos4',
                       '--threads', '4', *options, str(png), str(output)]
            start = time.perf_counter()
            subprocess.run(command, check=True)
            elapsed = time.perf_counter() - start
            subprocess.run([str(args.ktx), 'validate', str(output)], check=True)
            decoded = runtime / f'{body}-{tier}-{codec}-decoded.png'
            subprocess.run([str(args.ktx), 'extract', '--transcode', 'rgba8', '--level', '0',
                            str(output), str(decoded)], check=True)
            # Encoded row order is bottom-left; compare back in original north-up order.
            candidate = np.asarray(Image.open(decoded).convert('RGB').transpose(Image.Transpose.FLIP_TOP_BOTTOM), dtype=np.float64)
            if candidate.shape != original.shape:
                raise ValueError('Decoded dimensions changed')
            difference = candidate - original
            mse = float(np.mean(difference ** 2))
            record = {
                'body': body, 'tier': tier, 'codec': codec, 'size': list(image.size),
                'webp_bytes': reference.stat().st_size, 'ktx2_bytes': output.stat().st_size,
                'ktx2_sha256': hashlib.sha256(output.read_bytes()).hexdigest(),
                'reference_sha256': hashlib.sha256(reference.read_bytes()).hexdigest(),
                'encode_seconds': round(elapsed, 3),
                'rgb_psnr_db': round(10 * math.log10(255 ** 2 / mse), 3),
                'mean_absolute_error': round(float(np.mean(np.abs(difference))), 4),
                'p99_absolute_error': float(np.percentile(np.abs(difference), 99)),
                'max_absolute_error': float(np.max(np.abs(difference))),
                'monochrome_max_channel_spread': int(np.max(candidate.max(axis=2) - candidate.min(axis=2))) if body == 'europa' else None,
                'command': command,
            }
            results.append(record)
            print(json.dumps(record), flush=True)
    report = ROOT / 'docs/reports/codex/stage-05-ktx-pilot'
    report.mkdir(parents=True, exist_ok=True)
    (report / 'codec-results.json').write_text(json.dumps({
        'date': '2026-10-09', 'tool': version,
        'reference': 'Decoded accepted WebP; additional codec loss only, not original source fidelity',
        'encoded_origin': 'bottom-left for Three compressed flipY=false',
        'results': results,
    }, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
