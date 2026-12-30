#!/usr/bin/env python3
"""Regenerate browser-readable data.js from the two editable JSON sources."""
import json
from pathlib import Path
root = Path(__file__).resolve().parent
papers = json.loads((root / 'papers.json').read_text())
plan = json.loads((root / 'mirror-plan.json').read_text())
if len({p['id'] for p in papers}) != len(papers):
    raise ValueError('Duplicate paper IDs.')
for p in papers:
    for field in ('title','topic','type','level','url','note','id'):
        if not p.get(field):
            raise ValueError(f'Missing {field}: {p}')
    if not p['url'].startswith(('https://','http://')):
        raise ValueError(f"Invalid URL: {p['url']}")
(root/'data.js').write_text('window.PAPERS = '+json.dumps(papers,ensure_ascii=False,indent=2)+';\nwindow.MIRROR_PLAN = '+json.dumps(plan,ensure_ascii=False,indent=2)+';\n')
print(f'Built data.js with {len(papers)} readings and {len(plan["phases"])} stages.')
