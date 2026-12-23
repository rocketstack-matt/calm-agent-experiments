"""Optional: count direction text only on one common scale. Requires tiktoken."""
import json
import sys
from pathlib import Path
import tiktoken

enc = tiktoken.get_encoding('o200k_base')
lab = Path(__file__).parent
counts = []
handoff = '--handoff' in sys.argv
for size in ((44, 144) if handoff else (8, 40, 136)):
    stem = f'handoff-{len(counts)+1}' if handoff else f'proposed-{size}'
    book = json.loads((lab / f'{stem}.architecture.json').read_text())
    calm = json.dumps(book, ensure_ascii=False, separators=(',', ':'))
    text = (lab / f'{stem}.md').read_text()
    counts.append(dict(count=size, text=len(enc.encode(text)), calm=len(enc.encode(calm))))
    if handoff:
        counts[-1]['selected'] = len(enc.encode((lab / f'{stem}.selected.md').read_text()))
print(json.dumps(counts, indent=2))
