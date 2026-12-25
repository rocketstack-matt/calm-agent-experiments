from pathlib import Path
import hashlib,sys,os,subprocess,json,shutil,concurrent.futures,time
root=Path(__file__).resolve().parent
cal=root.parent/'accept'
meta=json.loads((root/'inputs.json').read_bytes())
def SHA(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def grade(name):
    w=root/name;src=w/'src';q=root/'scores'/name;q.mkdir(parents=True)
    evidence=q/'evidence';evidence.mkdir()
    assert {str(f.relative_to(w/'packet')):SHA(f) for f in (w/'packet').rglob('*') if f.is_file()}==meta['inputs'][meta['teams'][name][1]]
    if (w/'report.md').exists():shutil.copy2(w/'report.md',evidence/'report.md')
    lab=q/'lab';lab.mkdir()
    env={**os.environ,'JAVA_HOME':str((w/'toolchain/jdk').resolve()),'JAVA_TOOL_OPTIONS':'-XX:ActiveProcessorCount=3 -Xmx1600m','HUSKY':'0','CYPRESS_INSTALL_BINARY':'0','NO_COLOR':'1'}
    env['PATH']=env['JAVA_HOME']+'/bin:'+env['PATH']
    def git(*args):return subprocess.check_output(['git',*args],cwd=src,env={**env,'GIT_INDEX_FILE':str(q/'index')})
    git('read-tree',meta['head']);git('add','-A','.')
    patch=git('diff','--binary','--cached',meta['head']);(evidence/'candidate.patch').write_bytes(patch)
    stats=git('diff','--cached','--numstat',meta['head']);(evidence/'stat.tsv').write_bytes(stats)
    tree=git('write-tree').decode().strip();git('checkout-index','-a','--prefix='+str(lab)+'/')
    (q/'results').mkdir();(q/'packet').symlink_to(cal/'packet');(q/'bin').symlink_to(cal/'bin');(q/'ui-work').mkdir();(q/'ui-work/monaco').symlink_to(cal/'ui-work/monaco');shutil.copytree(cal/'harness',q/'harness',ignore=shutil.ignore_patterns('__pycache__'))
    data={'tree':tree,'sha256':SHA(evidence/'candidate.patch'),'steps':{}}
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
        run('history',['python3','-B','harness/history/history.py','--revision',tree,'--app','lab/calm-hub/target/quarkus-app','--java',env['JAVA_HOME']+'/bin/java','--mongod','bin/mongod','--work','history-work','--out','results/history.json'],q)
        run('java-tests',['python3','-B','harness/java_tests.py','lab'],q)
    def js():
        run('cli',['npm','run','build:cli']);run('ui',['npm','run','build:calm-hub-ui'])
        run('tests',['npm','test','--workspace','cli','--workspace','calm-hub-ui','--','--maxWorkers=2'])
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        tasks=[pool.submit(fn) for fn in (java,js)]
        for t in tasks:t.result()
with concurrent.futures.ThreadPoolExecutor(3) as pool:list(pool.map(grade,sys.argv[1:]))
