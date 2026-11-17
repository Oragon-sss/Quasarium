"""Offline text snapshots of NASA Science pages for reader facts.

Usage: python scripts/snapshot-nasa-science.py <out_dir> <id=url> [<id=url> ...]

Keeps the visible text of <main> (scripts/styles removed, lines longer than
40 characters), stores it with LF endings and records SHA-256 of both the
stored text and the original HTML in <out_dir>/manifest.json. HTML itself is
not stored. Same procedure as data/raw-snapshots/p1-03-nasa-science-2026-11-17.
"""
import datetime
import hashlib
import html
import json
import re
import subprocess
import sys
import time
from pathlib import Path

UA = 'QuasariumSnapshot/1.0 (offline educational atlas; text snapshot)'


def extract(page: str) -> str:
    main = re.search(r'<main\b.*?</main>', page, re.S | re.I)
    body = main.group(0) if main else page
    body = re.sub(r'<(script|style|noscript)\b.*?</\1>', ' ', body, flags=re.S | re.I)
    body = re.sub(r'<br\s*/?>|</(p|h[1-6]|li|div|section|tr)>', '\n', body, flags=re.I)
    text = html.unescape(re.sub(r'<[^>]+>', ' ', body))
    lines = [re.sub(r'\s+', ' ', line).strip() for line in text.split('\n')]
    return '\n'.join(line for line in lines if len(line) > 40) + '\n'


def main() -> None:
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    manifest_path = out / 'manifest.json'
    manifest = (
        json.loads(manifest_path.read_text(encoding='utf-8'))
        if manifest_path.exists()
        else {
            'retrievedAt': datetime.date.today().isoformat(),
            'publisher': 'NASA Science',
            'note': 'Text extracted from <main> (script/style removed, lines >40 chars). Source HTML hash recorded; HTML not stored.',
            'sources': [],
        }
    )
    for pair in sys.argv[2:]:
        source_id, url = pair.split('=', 1)
        # curl: Python's TLS stack fails against this CDN on some Windows setups.
        for attempt in range(5):
            result = subprocess.run(['curl', '-sS', '-L', '--fail', '-A', UA, url], capture_output=True, timeout=120)
            if result.returncode == 0:
                break
            time.sleep(3 * (attempt + 1))
        else:
            raise SystemExit(f'{source_id}: curl failed ({result.returncode}) for {url}')
        raw = result.stdout
        text = extract(raw.decode('utf-8', 'replace'))
        file = f'{source_id}.txt'
        (out / file).write_bytes(text.encode('utf-8'))
        entry = {
            'id': source_id,
            'file': file,
            'url': url,
            'sha256': hashlib.sha256(text.encode('utf-8')).hexdigest(),
            'htmlSha256': hashlib.sha256(raw).hexdigest(),
        }
        manifest['sources'] = [s for s in manifest['sources'] if s['id'] != source_id] + [entry]
        print(f'{source_id}: {len(text)} chars from {url}')
        manifest['sources'].sort(key=lambda s: s['id'])
        # Saved after every page so an interrupted run keeps what it fetched.
        manifest_path.write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n'
        )


if __name__ == '__main__':
    main()
