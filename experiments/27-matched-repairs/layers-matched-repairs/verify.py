"""Independent offline scoring of recorded HTTP graphs. No provider code is run."""
import hashlib, json, os
from pathlib import Path
from collections import Counter
os.chdir(Path(__file__).resolve().parent)
def read(p):return json.loads(Path(p).read_text())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
for manifest in ['manifest.sha256','frozen.sha256','second.sha256']:
    for line in Path(manifest).read_text().splitlines():
        digest,path=line.split('  ',1);assert sha(path)==digest,path
def matches(expect,row,section):
    if not row['valid'] or row['status']!=200:return False
    g=row['data']['graph'];edges=g.get('edges',[]);elements=g['nodes']+g.get('groups',[])
    ids={n['id']:n['calm'][0] if len(n.get('calm',[]))==1 else None for n in elements}
    if section!='next' and len(ids)!=len(elements):return False
    if section!='public' and len(set(e['id'] for e in edges))!=len(edges):return False
    if not set(expect.get('elements',[]))<=set(ids.values()):return False
    if not set(expect.get('visible',[]))<=set(ids[n['id']] for n in g['nodes']):return False
    if 'group' in expect:
        group=expect['group'];parents=[q['id'] for q in g.get('groups',[]) if ids[q['id']]==group['parent']]
        if not any(n.get('group') in parents and ids[n['id']]==group['child'] for n in g['nodes']):return False
        if not any(e['source'] in parents for e in edges):return False
    want=Counter((e['type'],e['source'],e['target'],tuple(e['relationship']) if section=='next' else (e['relationship'],)) for e in expect['edges'])
    got=Counter()
    for e in edges:
        types=[t for t in e.get('tags',[]) if t in ['Access','Serving','Assignment','Composition']]
        if len(types)!=1:return False
        got[types[0],ids.get(e['source']),ids.get(e['target']),tuple(e.get('calm',[]))]+=1
    return got==want
suite={'public':read('layers.spec.json')['cases'],**read('holdouts.json')}
def score(path):
    obs=read(path);assert len(obs['replies'])==sum(map(len,suite.values()))
    for section,items in suite.items():
        failed=set()
        for key,t in items.items():
            id=key if section=='public' else section+'-'+key
            if not matches(t['expect'],obs['replies'][id],section):failed.add(id)
        assert failed==set(obs['failures'][section]),(path,section,failed)
        assert len(items)-len(failed)==obs['matches'][section]
    return obs
for p in sorted(Path('calibration').glob('*.json')):print(p,score(p)['matches'])
for stage in 'RS':
    starts=read(stage+'.json');rows=read(stage+'-results.json');assert len(rows)==len(starts)==8
    for a,b in zip(rows[::2],rows[1::2]):
        assert a['source']==b['source'] and a['arm']!=b['arm']
        def common(r):return {k:v for k,v in starts[r['run']]['initial'].items() if not k.startswith('design/') and k not in ['TASK.md','GUIDE.md']}
        assert common(a)==common(b)
    for row in rows:
        run=row['run'];folder=Path('graded')/run;job=Path('jobs')/run
        assert row==read(folder/'result.json')
        base=Path('initial')/row['base'] if stage=='R' else Path('graded')/row['source']/'source'
        for name,digest in starts[run]['initial'].items():
            p=base/name if (base/name).is_file() else job/name
            assert sha(p)==digest,(run,p)
        answers=score(folder/'answers.json');assert answers['matches']==row['matches']
        log=job/'checks.ndjson';checks=[json.loads(s) for s in log.read_text().splitlines()] if log.exists() else []
        assert row['verifiedFinal']==any(q['binary']==row['digest'] and not q['failures'] for q in checks)
        if stage=='S':
            before=read(base.parent/'answers.json')['replies']
            for k,v in answers['replies'].items():
                if not k.startswith('next-'):assert v['data']['graph']==before[k]['data']['graph']
        print(run,row['arm'],row['matches'],'logged final contract:',row['verifiedFinal'])
for row in read('diagnostics.json'):
    obs=read('observations.json')[row['run']]
    assert [k for k,v in obs.items() if not matches(suite['public'][k]['expect'],v,'public')]==row['systemAccessFailures']
print('Matched paired inputs, logged builds, recorded verdicts and system-versus-service probes.')
