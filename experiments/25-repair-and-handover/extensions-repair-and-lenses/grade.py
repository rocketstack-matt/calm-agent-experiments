from pathlib import Path
import hashlib,sys,os,subprocess,json,shutil,concurrent.futures,time
root=Path(__file__).resolve().parent
cal=root.parent/'accept'
prior=root.parent/'wave-one'
meta=json.loads((prior/'inputs.json').read_bytes())
phase=sys.argv[1]
def SHA(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def grade(name):
    w=root/phase/name;src=w/'src';q=root/'scores'/(phase+name);q.mkdir(parents=True)
    evidence=q/'evidence';evidence.mkdir()
    expected=meta['inputs'][meta['teams'][name][1]] if phase=='repair' else json.loads((root/'packets.json').read_text())[meta['teams'][name][1]]
    assert {str(f.relative_to(w/'packet')):SHA(f) for f in (w/'packet').rglob('*') if f.is_file()}==expected
    for f in ['repair.md','report.md','review.md','baseline.txt']:
        if (w/f).exists():shutil.copy2(w/f,evidence/f)
    lab=q/'lab';lab.mkdir()
    env={**os.environ,'JAVA_HOME':str((w/'toolchain/jdk').resolve()),'JAVA_TOOL_OPTIONS':'-XX:ActiveProcessorCount=3 -Xmx1600m','HUSKY':'0','CYPRESS_INSTALL_BINARY':'0','NO_COLOR':'1'}
    env['PATH']=env['JAVA_HOME']+'/bin:'+env['PATH']
    def git(*args):return subprocess.check_output(['git',*args],cwd=src,env={**env,'GIT_INDEX_FILE':str(q/'index')})
    base=(w/'base.txt').read_text().strip() if phase!='repair' else subprocess.check_output(['git','rev-parse','HEAD'],cwd=src,text=True).strip()
    git('read-tree',base);git('add','-A','.')
    patch=git('diff','--binary','--cached',base);(evidence/'candidate.patch').write_bytes(patch)
    stats=git('diff','--cached','--numstat',base);(evidence/'stat.tsv').write_bytes(stats)
    tree=git('write-tree').decode().strip();git('checkout-index','-a','--prefix='+str(lab)+'/')
    (q/'results').mkdir();(q/'packet').symlink_to(cal/'packet');(q/'bin').symlink_to(cal/'bin');(q/'ui-work').mkdir();(q/'ui-work/monaco').symlink_to(cal/'ui-work/monaco');shutil.copytree(cal/'harness',q/'harness',ignore=shutil.ignore_patterns('__pycache__'))
    for f in ['probe.mjs','invalid.mjs','extra.mjs','package_check.mjs','java_tests.py']:
        shutil.copy2(prior/'scores/F/harness'/f,q/'harness')
    cache=(prior/name if phase=='repair' else root/'repair'/name)/'src/node_modules'
    if cache.exists():cache.rename(lab/'node_modules')
    data={'tree':tree,'base':base,'baseTree':git('rev-parse',base+'^{tree}').decode().strip(),'sha256':SHA(evidence/'candidate.patch'),'steps':{}}
    def run(stage,cmd,cwd=lab,limit=700):
        start=time.time()
        with (q/(stage+'.log')).open('wb') as out:
            try:rc=subprocess.run(cmd,cwd=cwd,env=env,stdout=out,stderr=subprocess.STDOUT,timeout=limit).returncode
            except subprocess.TimeoutExpired:rc=124
        data['steps'][stage]=[rc,round(time.time()-start,1),cmd];(evidence/'run.json').write_text(json.dumps(data,indent=2)+'\n');print(name,stage,rc,flush=True);return rc
    if run('install',['npm','ci','--prefer-offline','--no-audit','--no-fund']):return
    (q/'harness/node_modules').symlink_to(lab/'node_modules');run('schemas',['npm','run','calm-hub:copy-schemas'])
    def java():
        if run('hub',['./mvnw','-B','-ntp','-pl','calm-hub','-am','-Pserver-only','-Dquarkus.profile=proxy-auth','-DskipTests','package']):return
        run('java-tests',['python3','-B','harness/java_tests.py','lab'],q)
    def js():
        run('cli',['npm','run','build:cli']);run('ui',['npm','run','build:calm-hub-ui'])
        if phase!='repair':
            for pkg in ['c4','ea-layers']:
                run(pkg,['npm','run','build','--workspace','calm-hub-extensions/'+pkg])
                run(pkg+'-tests',['npm','test','--workspace','calm-hub-extensions/'+pkg,'--','--maxWorkers=2'])
        run('tests',['npm','test','--workspace','cli','--workspace','calm-hub-ui','--','--maxWorkers=2'])
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        tasks=[pool.submit(fn) for fn in (java,js)]
        for t in tasks:t.result()
    if data['steps']['hub'][0]:return
    def probes():
        for f in ['probe','extra','invalid']:
            run(f,['node','harness/'+f+'.mjs',name],q)
    def stores():
        for f in ['stores','durability','trace']:
            run(f,['python3','-B',str(root/(f+'.py')),q.name],q)
    def package():
        run('packaging',['node','harness/package_check.mjs'],q)
        if phase!='repair':run('lenses',['node',str(root/'lenses.mjs'),q.name],q)
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        tasks=[pool.submit(fn) for fn in (probes,stores,package)]
        for t in tasks:t.result()
with concurrent.futures.ThreadPoolExecutor(2) as pool:list(pool.map(grade,sys.argv[2:]))
