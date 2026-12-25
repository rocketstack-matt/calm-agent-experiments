"""Separate original scores, equivalent access paths, and observations of the same defect."""
from candidate import base,here,read,save,sha,f,compatible,sys
from qualify import observations,reference

def differences(a,b,path=''):
    if a==b:return []
    if isinstance(a,dict) and isinstance(b,dict):
        return [d for k in sorted(set(a)|set(b)) for d in (differences(a[k],b[k],path+'/'+k) if k in a and k in b else [path+'/'+k])]
    if isinstance(a,list) and isinstance(b,list) and len(a)==len(b):
        return [d for i,(x,y) in enumerate(zip(a,b)) for d in differences(x,y,path+'/'+str(i))]
    return [path]

def report(q):
    job=read(q/'job.json');ref=q.name=='reference'
    result={'job':sha(q/'job.json'),'tree':job['tree'],'checks':{},'mismatches':{}}
    for phase,variant in [('public','panels'),('private','final-ui'),('private','journeys')]:
        if variant=='journeys' and not (q/variant).exists():continue
        compatible(q,phase,False,variant)
    authored=read(q/'authored/report.json');b=authored['binding']
    assert b['assignmentSha256']==result['job'] and b['build']['runtime']['sha256']==job['build']['runtime']
    assert b['raw']==sha(q/'authored/raw.json') and b['logs']==sha(q/'authored/hub-logs.json')
    for k,p in [('probe','authored-storage.mjs'),('harness','harness.mjs'),('fixtures','fixtures.mjs')]:assert b[k]==sha(base/'authored'/p)
    for suite,count in [('snapshot/public-storage',45),('snapshot/public-browser' if ref else 'compatible/public-browser',21),('snapshot/private-storage',264),('final-ui/private-browser',115),('panels/public-browser',34),('authored',15)]:
        path=q/suite/'report.json';rows=read(path)['rows'];assert len(rows)==len(set(x['id'] for x in rows))<=count
        failed={x['id']:differences(x.get('actual'),x.get('expected')) for x in rows if not x['pass']}
        assert all(x['pass']==(x.get('actual')==x.get('expected')) for x in rows)
        result['checks'][suite]={'passed':len(rows)-len(failed),'failed':len(failed),'missing':count-len(rows),'expected':count,'report':sha(path)}
        result['mismatches'].update(failed)
    raw=read(q/'final-ui/private-browser/raw.json');result['network']={}
    for key in ['transport-reset','lost-response']:
        events=[e for e in raw if e.get('key')==key];requests=[e for e in events if e['kind']=='browser' and e['path'].endswith('/proposals/apply')]
        result['network'][key]=dict(browser=sum(e['kind']=='client' and e['event']=='request' for e in events),deliveries=len(requests),
            distinctBodies=len({f.fingerprint(r['body']) for r in requests}),versions=[e['versions'] for e in raw if e['kind']=='transport-observation'] if key=='transport-reset' else [])
    publication=base/('publication-repair' if q.name.endswith('-repair') else 'publication')/(q.name+'.json')
    if publication.exists():
        doc=read(publication);assert doc['binding']['job']==result['job'] and doc['binding']['build']['runtime']==job['build']['runtime']
        for k,file in [('probe','probe.mjs'),('pause','Pause.java')]:assert doc['binding'][k]==sha(publication.parent/file)
        for k in ['fixtures','harness']:assert doc['binding'][k]==sha(base/'storage'/(k+'.mjs'))
        result['publication']={}
        for item in doc['cases']:
            assert item['final']==item['afterRestart'] and set(item['documents'])==set(item['final'])
            assert all(v['status']==200 for v in item['documents'].values())
            assert item['documents']['1.1.0']['node']=='published'
            assert [e['publish'] for e in item['events'] if 'publish' in e]==[201]
            assert [e['apply'] for e in item['events'] if 'apply' in e]==['start',200]
            result['publication'][item['schedule']]=item['final']
    if ref:return result
    data=read(q/'snapshot-inherited.json');target=read(q/'snapshot-destination.json');pattern=read(q/'trace/result.json')['patterns']
    result['patterns']=[p['id'] for p in pattern];result['falseTargets']=target['failed']
    result['tests']={k:v[0] for k,v in read(q/'run.json')['steps'].items()}
    result['retained']={k:read(q/k/'result.json')['passed'] for k in ['inspection2-with','inspection2-without','settled']}
    result['retained']['reading']=[x['position']['after']['top'] for x in data['reading']]
    result['retained']['capacity']=sum(read(q/'boundary.json')['observations'][k]['passed'] for k in ['head','call-budget'])+read(base.parent/'comparisons/buffered/review/scores'/q.name/'score.json')['passed']
    result['retained']['noticeAndLimits']=read(q/'boundary.json')['hold']
    result['retained']['unresolved']=read(q/'private-review.json')['prior']['unresolved']
    if (q/'restored-cli').exists():
        original=read(q/'results/boundaries.json');restored=read(q/'restored-cli/results/boundaries.json')
        assert restored['binding']==original['binding'] and restored['appSha256']==original['appSha256']==job['build']['jar']
        assert all(sha(q/'harness'/p)==sha(q/'restored-cli/harness'/p) for p in ['fixture.mjs','dedicated.mjs'])
        result['retained']['restoredCli']=[r['id'] for r in restored['rows'] if r['id'].startswith('dispatch.cli.') and r['actual']==r['expected']]
    schema=next(r for r in read(q/'retro/results/probe.json')['report']['rows'] if r['id']=='schema')
    result['schemaDiff']=differences(schema['actual'],schema['expected'])
    updated=read(base/'adjusted/review/scores'/q.name/'guided/private-keystone/report.json')
    result['numeric']={r['id']:r['pass'] for r in updated['rows'] if r['id'].startswith('keystone.unmapped.') or r['id']=='keystone.refusals.store-unchanged'}
    return result

if __name__=='__main__':
    for name in sys.argv[2:]:
        q=(base/'review' if name=='reference' else here)/'scores'/name
        if name!='reference' and sys.argv[1]=='capture':
            for key,data in [('inherited',observations(q)),('destination',reference(q))]:
                path=q/('snapshot-'+key+'.json')
                if not path.exists():save(path,data)
                else:assert read(path)==data
        result=report(q);path=q/'findings.json'
        if sys.argv[1]=='capture' and not path.exists():save(path,result)
        else:assert read(path)==result
        print(name,[(k,v['passed'],v['missing']) for k,v in result['checks'].items()],sorted({p for paths in result['mismatches'].values() for p in paths}))
