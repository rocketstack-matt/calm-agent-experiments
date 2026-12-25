"""Verify recorded results without a toolchain, an agent or a network connection."""
from pathlib import Path
import hashlib, json, sys
root=Path(__file__).resolve().parent
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p): return json.loads(p.read_bytes())
def hashes(folder): return {p.relative_to(folder).as_posix():digest(p) for p in folder.rglob('*') if p.is_file()}
if not __debug__:sys.exit('Run Python without -O to enable assertions')
for filename in ['SHA256SUMS','frozen.sha256']:
    for line in (root/filename).read_text().splitlines():
        sha,rel=line.split('  ',1)
        assert digest(root/rel)==sha,rel
inputs=read(root/'inputs.json')
for arm,expected in inputs['inputs'].items():assert hashes(root/arm)==expected,arm
assert digest(root/'wave-1-acceptance.zip')==inputs['evaluator']
spec=read(root/'spec/1-framework.spec.json'); enriched=read(root/'calm/1-framework.spec.json')
for rule in enriched['checks'].values():del rule['covers']
assert spec==enriched and sum(len(rule.get('cases',{})) for rule in spec['checks'].values())==23
assert len(inputs['teams'])==6
print('run model arm files added removed browser+CLI+MCP shared-limit panel-calls integer(Nitrite,Mongo) restart(Nitrite,Mongo)')
for name in [*inputs['teams'],'reference']:
    d=root/'scores'/name
    def result(label):return read(d/'results'/(label+'.json'))
    if name!='reference':
        run=read(d/'evidence/run.json');arm=inputs['teams'][name]
        assert run['sha256']==digest(d/'evidence/candidate.patch')
        assert all(run['steps'][k][0]==0 for k in ['install','cli','hub','ui','tests'])
        assert result('lab-java')['code']==0 and result('lab-java')['suites']
        assert result('history')['revision']==run['tree']
        stats=[line.split('\t') for line in (d/'evidence/stat.tsv').read_text().splitlines()]
        size=[len(stats),*[sum(int(row[k]) for row in stats if row[k]!='-') for k in (0,1)]]
    else:arm=['historical','reference'];size=['-']*3
    rows={r['id']:r['pass'] for r in result('probe')['rows']}
    clients=all(rows.get(k) for k in ['cli','mcp','rest','browser.screen','browser.designer'])
    shared=all(rows.get(k) for k in ['budget.shared','budget.recovered'])
    stores=result('stores');integer=[s['integer']['status'] for s in stores.values()]
    checks=result('durability'); restart=[]
    for store in stores:
        tests=[r for r in checks if r['store']==store and r['id'].startswith('restart.')]
        restart.append('blocked' if not tests else len(tests)==5 and all(r['passed'] for r in tests))
    panels=result('trace')['panel']
    print(name,*arm,*size,clients,shared,len(panels),integer,restart)
    if name in ['A','C','E','F','reference']:
        assert clients and shared and restart==[True,True]
        assert all(rows[k] for k in ['rest.identity','mcp.identity','cli.identity','refusal','audit.lost','readonly','rollback'])
        for s in stores.values():
            t=s['transition']
            assert [t[k] for k in ['only-first','only-second','switch','stale','exit','delete-denied','delete-root']]==[403,403,201,409,'ok',403,204]
            assert t['data']==[{'label':v} for v in ['end','middle','start']] and t['deleted']==[404]*3
    if name in ['E','reference']:
        assert all(s[k]['exact'] for s in stores.values() for k in ['plain','nested','integer','combined'])
        assert all(all(r['pass'] for r in result(label)['rows']) for label in ['probe','boundaries','startup-probes','packaged'])
        assert len(checks)==70 and all(r['passed'] for r in checks)
    if name in ['A','F']:
        assert integer==[201,500] and stores['mongo']['nested']['exact']==(name=='F')
        assert bool(panels)==(name=='A')
    if name=='C':assert integer==[400,400]
print('Record checks passed. This verifies archived observations, not full product acceptance.')
