from pathlib import Path
from statistics import median
import json,tiktoken
root=Path(__file__).parent
read=lambda name:json.loads((root/(name+'.json')).read_text())
enc=tiktoken.get_encoding('o200k_base')
size=lambda s:len(enc.encode_ordinary(s))
cases=read('cases')
routes=read('routes')
source=read('source')
answers=read('answers')
report={}
for method in [*routes[0], 'source']:
    parts=[(source[i] if method=='source' else r[method])['text'] for i,r in enumerate(routes)]
    report[method]={'tokens':[size(p) for p in parts], 'median':median(size(p) for p in parts),'total':sum(size(p) for p in parts)}
for method in ['paths','notes','index','calm']:
    nums=[size(v['request']['prompt']) for k,v in answers.items() if k.startswith('blind-'+method+'-')]
    report[method]={'tokens':nums,'median':median(nums),'total':sum(nums)}
records=read('review-inputs')['allocation']
report['reviews']={r['mode']:size(r['direction']) for r in records}
print(json.dumps(report,indent=2))
