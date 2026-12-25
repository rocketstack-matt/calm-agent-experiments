"""Derive the comparable observations and the separate diagnostic results from archived reports."""
from archive import base, root, here, sha, read, sys, re, json

def scheduled(name, job, scenario):
    probe=base/scenario
    if scenario=='publication' and name.endswith('-repair'):probe=base/'publication-repair'
    p=base/'upstream'/(scenario+'.json') if name=='upstream' else probe/(name+'.json')
    data=read(p);b=data['binding']
    assert b['job']==sha(job) and all(read(job)['build'][k]==v for k,v in b['build'].items())
    assert b['probe']==sha(probe/'probe.mjs') and b['pause']==sha(probe/'Pause.java')
    for key in ['fixtures','harness']:assert b[key]==sha(base/'storage'/(key+'.mjs'))
    cases={c['schedule']:c for c in data['cases']}
    assert len(cases)==len(data['cases'])
    for c in cases.values():
        assert c['afterRestart']==c['final']
        times=[e['ms'] for e in c['events']];assert times==sorted(times)
    if scenario=='publication':
        assert cases['release-first']['final']==['1.0.0','1.1.0','1.2.0-SNAPSHOT']
        assert cases['apply-first']['final']==['1.0.0','1.1.0']
        for k in ['mapping','store']:
            c=cases[k];events=c['events']
            assert [next(i for i,e in enumerate(events) if key in e) for key in ['paused','publish','resume']]==sorted(i for i,e in enumerate(events) if set(e)&{'paused','publish','resume'})
            assert c['documents']['1.1.0']['node']=='published'
        return {k:cases[k]['afterRestart'] for k in ['mapping','store']}
    for k,status in [('writer-first',409),('undo-first',200)]:
        assert cases[k]['status']==status and cases[k]['final']=='independent'
    c=cases['overlap'];a,start,pause,writer,resume,end=c['events']
    assert a['applied']=='1.1.0-SNAPSHOT' and start['undo']=='start' and pause['paused'].startswith('paused 1.1.0-SNAPSHOT ')
    assert writer['writer']==200 and writer['readBack']=='independent' and resume['resume']=='requested'
    assert end['node']==c['afterRestart'] and end['undo']==c['status']
    return {'status':c['status'],'afterRestart':c['afterRestart'],'safeUndo':c['status']==409 and c['afterRestart']=='independent'}

def row(name):
    if name=='upstream':
        q=base/'upstream';original=read(root/'product/upstream/job.json')
        assert read(q/'job.json')['revision']==original['revision'] and read(q/'job.json')['build']['runtime']==original['runtime']
    else:q=(base/'review' if name=='reference' else here)/'scores'/name
    job=q/'job.json'
    result={key:scheduled(name,job,key) for key in ['undo-order','publication']}
    if name=='upstream':return result
    rec=read(q/'findings.json');checks=list(rec['checks'].items())
    assert [r['expected'] for _,r in checks]==[45,21,264,115,34,15]
    result['matches']=[r['passed'] for _,r in checks]
    result['missing']=[r['missing'] for _,r in checks]
    result['comparable']=sum(result['matches'][:4]);result['network']=rec['network']
    audit='storage.private.audit.apply-denied'
    mismatches={k:v for k,v in rec['mismatches'].items() if k!=audit and not k.startswith('storage.authored.')}
    result['headerOnly']=sum(bool(v) and all(s.endswith(('/title','/description')) for s in v) for v in mismatches.values())
    raw=read(q/'snapshot/private-storage/hub-logs.json')
    line,=[line for log in raw for line in log['lines'] if 'actor=[reader]' in line and 'entityId=[barrier]' in line and 'outcome=[DENIED]' in line]
    fields=dict(re.findall(r'(actor|action|namespace|entityId|version|outcome)=\[([^\]]*)\]',line))
    result['audit']=fields
    assert fields['namespace']=='estuary' and (fields['action']=='CREATE')==(audit not in rec['mismatches'])
    rows={r['id']:r['pass'] for r in read(q/'snapshot/private-storage/report.json')['rows']}
    assert all(rows['storage.private.'+k] for k in ['refused.reader','refused.versions','refused.content','audit.apply-created','audit.reuse-and-undo'])
    if name!='reference':
        run=read(q/'run.json');result['paths']=len(run['paths']);result['tree']=run['tree']
        result['actor']=read(base/'started.json')['actors'][name.split('-')[0]]
        result['task']=read(base/'runs.json')[name]
        result['assistants']=sum(read(q/'continuation/review.json')['selected'].values())
        result['typeDiagnostics']=len(re.findall(r'error TS\d+:',(q/'types.log').read_text()))
        result['saved']={k:rec[k] for k in ['falseTargets','patterns','numeric','retained','tests']}
        if name.endswith('-repair'):
            label=name.split('5')[0]
            previous=label+'-repair'
            folders=[root/'scores'/previous,root/'lenses/scores'/(previous if label=='birch' else label),
                     root/'workspace/scores'/previous,here/'scores'/run['guidedParent'],q]
            counts={}
            for folder in folders:
                paths=[s.split('\t')[2] for s in (folder/'stat.tsv').read_text().splitlines()]
                assert len(paths)==len(set(paths))
                for p in paths:counts[p]=counts.get(p,0)+1
            result['fiveWaves']={'folders':[str(d.relative_to(root)) for d in folders], 'distinctPaths':len(counts),
                'revisited':sum(n>1 for n in counts.values()), 'everyWave':sorted(p for p,n in counts.items() if n==5)}
            result['privateBrowserReplicates']={}
            for attempt in ['repeat-one','repeat-two']:
                rep=read(q/attempt/'private-browser/report.json')
                assert rep['binding']['assignmentSha256']==sha(job)
                assert all(r['pass']==(r['actual']==r['expected']) for r in rep['rows'])
                result['privateBrowserReplicates'][attempt]=rep['summary']
    return result

if __name__=='__main__':
    assert __debug__
    names=sys.argv[2:] or ['reference','upstream',*read(base/'runs.json')]
    table={name:row(name) for name in names}
    path=base/'summary.json'
    if sys.argv[1]=='capture':
        assert not sys.argv[2:] and not path.exists()
        path.write_text(json.dumps(table,indent=2)+'\n')
    if sys.argv[1]=='verify':assert read(path)==table
    for name,r in table.items():print(name,r.get('matches'),r['undo-order'],r['publication']['store'])
