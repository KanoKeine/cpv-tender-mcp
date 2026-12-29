"""Rebuild data/cpv.json.gz from TED's unmodified CPV 2008 XML with Python 3."""
import gzip
import hashlib
import json
from pathlib import Path
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET

src = Path(sys.argv[1]).read_bytes()
digest = '542fb7a8f35f5d0e377fd0ee621e78d0804705578c4c913dc90ec012310e59ff'
if hashlib.sha256(src).hexdigest() != digest:
    raise SystemExit('Expected the uncompressed CPV 2008 XML recorded in DATA.md')
root = ET.fromstring(src)
languages = 'EN DE ES FR IT NL PL PT'.split()
rows = []
for node in root:
    labels = {n.get('LANG'): ' '.join(unicodedata.normalize('NFC', ''.join(n.itertext())).split())
              for n in node.findall('TEXT')}
    row = [node.get('CODE')] + [labels[lang] for lang in languages]
    if not all(row) or not re.fullmatch(r'[0-9]{8}-[0-9]', row[0]):
        raise SystemExit('Incomplete or malformed CPV entry')
    rows.append(row)
if sorted(set(r[0][:8] for r in rows)) != [r[0][:8] for r in rows] or len(rows) != 9454:
    raise SystemExit('Missing or duplicate CPV codes')
content = json.dumps(dict(languages=languages, rows=rows), ensure_ascii=False,
                     separators=(',', ':')).encode('utf-8')
target = Path(__file__).resolve().parents[1] / 'data' / 'cpv.json.gz'
target.parent.mkdir(exist_ok=True)
with target.open('wb') as out:
    with gzip.GzipFile(filename='', fileobj=out, mode='wb', mtime=0, compresslevel=9) as z:
        z.write(content)
print(f'{len(rows)} codes • {len(languages)*len(rows)} labels • {target.stat().st_size} bytes')
