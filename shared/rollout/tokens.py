from pathlib import Path
import json, statistics, tiktoken
here=Path(__file__).parent
enc=tiktoken.get_encoding('o200k_base')
def count(s):return len(enc.encode_ordinary(s))
def load(name):return json.loads((here/(name+'.json')).read_text())
rows={}
for row in load('stage4'):
    key=row['id']
    texts=[p.read_text() for p in sorted((here/'records').glob(key+'-v*'))]
    assert len(texts)==4
    sizes=list(map(count,texts))
    rows[key]={'docs':sizes,'history':sum(sizes),'response':count(row['record'])}
    if key.startswith('calm'):
        rows[key]['minified']=sum(count(json.dumps(json.loads(s),separators=(',',':'))) for s in texts)
print(json.dumps(rows,indent=2))
