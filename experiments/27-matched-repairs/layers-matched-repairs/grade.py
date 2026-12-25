from setup import *
from concurrent.futures import ThreadPoolExecutor
import re, subprocess as sp

def grade(run):
    row=inputs[run];n=row['n'];p=root/'jobs'/run
    base=root/'initial'/n if stage=='R' else root/'graded'/row['source']/'source'
    dest=root/'graded'/run;work=dest/'source'
    initial=row['initial'];files=tree(p)
    changed=sorted(k for k in files.keys()|initial.keys() if files.get(k)!=initial.get(k))
    assert all(k.startswith(str(sub)+'/') and k.endswith(('.ts','.js')) and 'config' not in k for k in changed),changed
    clone(base,work);dep(work,n)
    shutil.copy2(root/'layers.spec.json',work/'layers.spec.json')
    for k in changed:
        (work/k).parent.mkdir(exist_ok=True,parents=True)
        if (p/k).exists():shutil.copy2(p/k,work/k)
        else:(work/k).unlink()
    patch=sp.run(['diff','-ruN',str(base.relative_to(root)/sub),str(work.relative_to(root)/sub)],cwd=root,capture_output=True,text=True)
    assert patch.returncode==1
    (dest/'submission.diff').write_text(patch.stdout)
    result={'run':run,'arm':row['arm'],'base':n,'source':row['source'],'changed':changed}
    for label,args in [('build',['run','build']),('unit',['test'])]:
        r=sp.run(['npm',*args,'-w',str(sub)],cwd=work,capture_output=True,text=True,timeout=100)
        (dest/(label+'.log')).write_text((r.stdout+r.stderr).replace(str(root),'.'))
        result[label]=r.returncode==0
        if label=='unit':result['tests']=re.findall(r'(?:Tests\s+|ℹ pass )(\d+)',r.stdout)
    result['digest']=sha(work/sub/'dist/main.js')
    sp.run(['node','score.mjs',str(work/sub),str(dest/'answers.json'),run],cwd=root,capture_output=True,check=True,timeout=60)
    answers=load(dest/'answers.json');result['matches']=answers['matches']
    result['go']=result['build'] and result['unit'] and result['matches']['public']==16 and result['matches']['unseen']==12
    if stage=='S':result['go'] &= result['matches']['next']==11
    evidence=p/'checks.ndjson';checks=[json.loads(x) for x in evidence.read_text().splitlines()] if evidence.exists() else []
    result['checks']=[16-len(x['failures']) for x in checks];result['verifiedFinal']=any(x['binary']==result['digest'] and not x['failures'] for x in checks)
    result['database']=next(node['tags'] for node in answers['replies']['database']['data']['graph']['nodes'] if node['calm']==['db'])
    save(dest/'result.json',result);print(run,result['arm'],result['tests'],result['matches'],result['go'],result['checks'],result['verifiedFinal'],result['database'],flush=True)
    return result

stage=sys.argv[1];inputs=load(root/(stage+'.json'))
with ThreadPoolExecutor(max_workers=4) as pool: rows=list(pool.map(grade,inputs))
save(root/(stage+'-results.json'),rows)
if stage=='R':
    chosen={}
    for n,prefer in zip('ACEF',['index','index','calm','calm']):
        pair=[r for r in rows if r['base']==n];chosen[n]=max(pair,key=lambda r:(r['go'],r['arm']==prefer))['run']
    save(root/'selection.json',chosen)
