from pathlib import Path
import json, statistics, tiktoken
root=Path(__file__).parent
enc=tiktoken.get_encoding('o200k_base')
def size(s): return len(enc.encode_ordinary(s))
def load(name): return json.loads((root/name).read_text())
def summary(a): return dict(min=min(a),median=statistics.median(a),max=max(a))
answers=load('answers.json')|load('short-answers.json')
costs={k:{'input':size(v['request']['prompt']),'output':size(v['answer'])} for k,v in answers.items()}
editions={}
for a in load('allocation.json'):
    name=a['id']
    docs=[(root/(name+'-'+str(i)+('.architecture.json' if a['arm']=='calm' else '.md'))).read_text().strip() for i in range(8)]
    editions[name]={str(i):size(s) for i,s in enumerate(docs)}
    if a['arm']=='calm':
        for key in ['compact','small','mirror','impact']:
            editions[name][key]=size((root/(name+'-'+key+'.txt')).read_text().strip())
    if a['arm']=='journal':
        editions[name]['latest']=size(docs[7][len(docs[6]):].strip())
        editions[name]['wide']=size(answers['wide-'+name+'-0-7']['request']['prompt'].split('No guesses: use null for an unknown answer.\n\n')[1].split('\n\nPrepare a release review')[0])
    for metric in ['input','output']:
        editions[name][metric]=sum(v[metric] for k,v in costs.items() if k.startswith(('w-'+name+'-','fix-'+name+'-')))
report={}
for arm in ['journal','manual','index','calm']:
    histories=[v for k,v in editions.items() if k.startswith(arm)]
    report[arm]={k:summary([h[k] for h in histories]) for k in histories[0]}
for label in ['small','whole','compact','full-calm','full-index','full-manual','full-journal']:
    report[label+'Prompt']=summary([v['input'] for k,v in costs.items() if k.startswith(label) and (not label.startswith('full') or k.endswith('-7'))])
print(json.dumps(dict(report=report,editions=editions,costs=costs),indent=2))
