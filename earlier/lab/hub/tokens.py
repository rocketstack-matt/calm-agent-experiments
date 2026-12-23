import json
from pathlib import Path
import tiktoken

base = Path(__file__).parent
answers = json.loads((base / 'answers.json').read_text())
series = json.loads((base / 'results.json').read_text())['series']
enc = tiktoken.get_encoding('o200k_base')
size = lambda key: len(enc.encode(answers[key]['request']['prompt']))
stats = []
for track in series:
    planner = next(x['i'] for x in series if x['model'] == track['model'] and x['arm'] == 'lookup')
    stages = []
    for m, s in enumerate(track['stages'], 1):
        stages.append(dict(
            planning=sum(size(f'{planner}-{m}-{j}-0') for j, o in enumerate(s['orders']) if o['keys']),
            coding=sum(size(o['id']) for o in s['orders']),
            repairs=size(s['repair']) if 'repair' in s else 0))
    stats.append(stages)
print(json.dumps(stats, indent=2))
