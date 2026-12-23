#!/usr/bin/env python3
"""Adds ?v=<content hash> to local .css and .js links in every HTML page of a folder.

Browsers keep these files for hours, so without a version a returning visitor can get a new page with old scripts.
The deploy workflow runs this on its own copy of public/; the pages in the repo stay unstamped.
Usage: stamp-assets.py <folder>
"""
import hashlib, pathlib, re, sys

root = pathlib.Path(sys.argv[1]).resolve()
LINK = re.compile(r'(<(?:script|link)\b[^>]*?\b(?:src|href)=")((?!https?:|//)[^"?#]+\.(?:css|js))(")')
hashes, pages, links = {}, 0, 0

def digest(f):
    if f not in hashes:
        hashes[f] = hashlib.sha256(f.read_bytes()).hexdigest()[:10]
    return hashes[f]

for page in root.rglob('*.html'):
    html = page.read_bytes().decode('utf-8')
    def stamp(m):
        global links
        url = m.group(2)
        f = root / url.lstrip('/') if url.startswith('/') else page.parent / url
        if not f.is_file():
            return m.group(0)
        links += 1
        return f'{m.group(1)}{url}?v={digest(f)}{m.group(3)}'
    new = LINK.sub(stamp, html)
    if new != html:
        page.write_bytes(new.encode('utf-8'))
        pages += 1
print(f'stamped {links} links in {pages} pages')
