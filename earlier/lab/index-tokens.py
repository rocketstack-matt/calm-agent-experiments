"""Compare all delivered text using a single reference tokenizer, not billed usage."""
import json
from pathlib import Path
import tiktoken

lab = Path(__file__).parent
answers = json.loads((lab / 'index-answers.json').read_text())
reviews = json.loads((lab / 'index-reviews.json').read_text())
enc = tiktoken.get_encoding('o200k_base')
counts = {}
for run in reviews['runs']:
    prompt = answers[run['id']]['request']['prompt']
    index = prompt.split('Standing index:\n')[1].split('\n\nCurrent scan:')[0]
    row = counts.setdefault(run['format'], {'index': 0, 'input': 0, 'output': 0})
    row['index'] += len(enc.encode(index))
    row['input'] += len(enc.encode(prompt))
    row['output'] += len(enc.encode(run['answer']))
print(json.dumps(counts, indent=2))
