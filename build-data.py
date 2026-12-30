#!/usr/bin/env python3
"""Regenerate browser-readable data.js from the two editable JSON sources."""
import json
from pathlib import Path
root = Path(__file__).resolve().parent
papers = json.loads((root / 'papers.json').read_text())
plan = json.loads((root / 'mirror-plan.json').read_text())
meta = json.loads((root / 'topic-meta.json').read_text())
physics = json.loads((root / 'physics-track.json').read_text())
assert len(plan['phases']) == 8 and len(physics['modules']) == 8
for p in plan['phases']:
    assert p['featuredExercises'] and p['exerciseCount'] and p['workbookUrl']
for m in physics['modules']:
    assert all(r['title'] and r['authors'] and r['url'].startswith('https://') for r in m['readings'])
if len({p['id'] for p in papers}) != len(papers):
    raise ValueError('Duplicate paper IDs.')
for p in papers:
    for field in ('title','authors','topic','type','level','url','note','id'):
        if not p.get(field):
            raise ValueError(f'Missing {field}: {p}')
    if not p['url'].startswith(('https://','http://')):
        raise ValueError(f"Invalid URL: {p['url']}")
(root/'data.js').write_text('window.PAPERS = '+json.dumps(papers,ensure_ascii=False,indent=2)+';\nwindow.MIRROR_PLAN = '+json.dumps(plan,ensure_ascii=False,indent=2)+';\nwindow.TOPIC_META = '+json.dumps(meta,ensure_ascii=False,indent=2)+';\nwindow.PHYSICS_TRACK = '+json.dumps(physics,ensure_ascii=False,indent=2)+';\n')
print(f'Built data.js with {len(papers)} readings and {len(plan["phases"])} stages.')
