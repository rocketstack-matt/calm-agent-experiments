"""Offline evidence verification. Optionally replay the four diffs against an exported baseline Git tree."""
from pathlib import Path
import hashlib,json,os,subprocess as sp,sys,tempfile,zipfile
root=Path(__file__).resolve().parent
def sha(x):return hashlib.sha256(x).hexdigest()
def load(path):return json.loads((root/path).read_bytes())
def semantic_results(folder):
    rows=load(folder/'results/semantics.json')
    assert len(rows)==8
    comparisons={}
    for row in rows:
        graph=row['data']['graph']; nodes={x['id']:x for x in graph['nodes']}
        case=row['param']+'/'+row['variant']
        if row['provider']=='c4':
            target={'person':'Person','software-system':'Software System'}[row['variant']]
            matches=any(n['label']=='Client' and target in n['tags'] for n in nodes.values())
        else:
            calls=[r['relationship-type']['connects'] for r in row['input']['document']['relationships']]
            labels={n['unique-id']:n['name'] for n in row['input']['document']['nodes']}
            expected=[(labels[c['destination']['node']],labels[c['source']['node']]) for c in calls]
            observed=[(nodes[e['source']]['label'],nodes[e['target']]['label']) for e in graph.get('edges',[]) if 'Serving' in e['tags']]
            matches=observed==expected
        comparisons[case]=row['status']==200 and row['valid'] and matches
    assert len(comparisons)==8
    return comparisons
def verify():
    for name in ['SHA256SUMS','second.sha256','frozen.sha256']:
        for line in (root/name).read_text().splitlines():
            digest,p=line.split('  ',1);assert sha((root/p).read_bytes())==digest,p
    for arm,manifest in load('packets.json').items():
        for f,digest in manifest.items():assert sha((root/arm/f).read_bytes())==digest
    for spec in ['1-framework','2-lenses']:
        a=load('calm/'+spec+'.spec.json')
        for check in a['checks'].values():check.pop('covers')
        assert a==load('spec/'+spec+'.spec.json')
    reference=load('reference/results/lenses.json')['rows']
    assert len(reference)==59 and all(x['pass'] for x in reference)
    assert all(semantic_results(root/'reference').values())
    old=root/'wave-one-comparison.zip';assert sha(old.read_bytes())=='6431027121e5f2ad8588503013ab501751118ffb401e03c2909763c8d96aadf4'
    with zipfile.ZipFile(old) as z:
        teams=json.loads(z.read('inputs.json'))['teams']
        for n in teams:
            initial=json.loads(z.read(f'scores/{n}/evidence/run.json'))
            repair=load(f'scores/repair{n}/evidence/run.json');handoff=load(f'second/{n}/status.json');second=load(f'scores/second{n}/evidence/run.json')
            assert initial['tree']==repair['baseTree'] and repair['tree']==handoff['repair'] and handoff['tree']==second['baseTree']
            if handoff['disposition']=='progress':
                folder=root/f'scores/second{n}'
                app=load(folder/'results/lens-calls.json')['appSha256']
                for label in ['lenses','selection','linked']:
                    actual=load(folder/f'results/{label}.json')
                    assert actual['appSha256']==app
                    assert [r['id'] for r in actual['rows']]==[r['id'] for r in load(f'reference/results/{label}.json')['rows']]
                    assert all(r['pass']==(r['actual']==r['expected']) for r in actual['rows'])
                assert [r['input'] for r in load(folder/'results/semantics.json')]==[r['input'] for r in load('reference/results/semantics.json')]
            patches=[z.read(f'scores/{n}/evidence/candidate.patch'),(root/f'scores/repair{n}/evidence/candidate.patch').read_bytes(),(root/f'second/{n}/prerequisite.patch').read_bytes(),(root/f'scores/second{n}/evidence/candidate.patch').read_bytes()]
            for patch,record in zip(patches,[initial,repair,handoff,second]):
                if 'sha256' in record:assert sha(patch)==record['sha256']
            if len(sys.argv)>1:
                with tempfile.TemporaryDirectory(dir=root) as d:
                    def git(*args,input=None):return sp.check_output(['git',*args],cwd=sys.argv[1],env={**os.environ,'GIT_INDEX_FILE':d+'/index'},input=input).decode().strip()
                    git('read-tree','9e888ba696e8be3eb45a4c10f6d078f3835b9847')
                    for patch,record in zip(patches,[initial,repair,handoff,second]):
                        if patch:git('apply','--cached','--whitespace=nowarn','-',input=patch)
                        assert git('write-tree')==record['tree'],(n,record['tree'])
            for phase in ['repair','second']:
                assert summarize(root/'scores'/(phase+n))==load('summary.json')[n][phase]
            print(n,teams[n],handoff['disposition'],second['tree'])
    print('Verified inputs, reference, patch hashes, continuity and summaries.'+(' Replayed 24 steps.' if len(sys.argv)>1 else ''))
def summarize(d):
    def read(s):return json.loads((d/'results'/(s+'.json')).read_bytes())
    def has(s):return (d/'results'/(s+'.json')).is_file()
    def diff(s):return [x['id'] for x in read(s)['rows'] if not x['pass']] if has(s) else None
    steps=json.loads((d/'evidence/run.json').read_bytes())['steps']
    changes=[x.split('\t') for x in (d/'evidence/stat.tsv').read_text().splitlines()]
    obs={s:diff(s) for s in ['probe','boundaries','startup-probes','packaged','lenses']}
    if has('lenses'):obs['lensObservations']=len(read('lenses')['rows'])
    if has('selection'):obs['selection']=diff('selection')
    if has('linked'):obs['linked']=diff('linked')
    if has('semantics'):obs['supplementaryDifferences']=[k for k,v in semantic_results(d).items() if not v]
    if has('git'):
        g=read('git');obs['gitUnchanged']=g.get('cloneClean') and g['refsBefore']==g['refsAfter']
    obs['files']=len(changes);obs['lines']=[sum(int(x[i]) for x in changes if x[i].isdigit()) for i in [0,1]]
    obs['commands']={k:v[0] for k,v in steps.items()}
    if has('probe'):
        passed={x['id'] for x in read('probe')['rows'] if x['pass']}
        obs['journey']={'browser.screen','browser.designer','rest','cli','mcp'}<=passed
    if has('durability'):obs['durability']=[x['store']+'.'+x['id'] for x in read('durability') if not x['passed']]
    if has('trace'):obs['panel']=read('trace')['panel']
    if has('stores'):
        obs['data']={k:[item for item in ('plain','integer','nested','combined') if not s[item].get('exact')] for k,s in read('stores').items()}
    if has('numeric'):obs['additionalNumbers']=[x.get('exact',x['status']) for x in read('numeric')]
    return obs
if __name__=='__main__':verify()
