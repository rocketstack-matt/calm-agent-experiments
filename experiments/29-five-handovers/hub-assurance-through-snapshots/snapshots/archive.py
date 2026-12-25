from pathlib import Path
import hashlib,json,re,subprocess,sys,tempfile,zipfile

base=Path(__file__).resolve().parent
root=base.parent;here=root/'review';out=root.parents[1]/'artifacts'
prior=out/'hub-disclosed-handover.zip'
read=lambda p:json.loads(p.read_bytes())
digest=lambda data:hashlib.sha256(data).hexdigest()
sha=lambda p:digest(p.read_bytes())

def verify():
    assert __debug__
    subprocess.run(['sha256sum','--quiet','-c','snapshots.sha256'],cwd=root,check=True)
    def run(*args):subprocess.run([sys.executable,'-B',*args],cwd=root,check=True)
    run('review/disclosure_archive.py','verify')
    from candidate import compatible
    from qualify import reference,observations
    run('snapshots/findings.py','verify','reference',*read(base/'runs.json'))
    run('snapshots/summary.py','verify')
    for name in read(base/'runs.json'):
        q=here/'scores'/name
        job=read(q/'job.json');r=read(q/'run.json');entry=base/'preflight'/name.split('-')[0]/'entry.json'
        assert job['export']==sha(q/'run.json') and r['tree']==job['tree'] and r['patch']==sha(q/'candidate.patch')
        assert r['entry']==sha(entry) and r['base']==read(entry)['head'] and r['qualification']==read(entry)['qualification']
        assert r['snapshotInstruction']==sha(base/'started.json') and all(sha(q/k)==v for k,v in read(q/'review-seal.json').items())
        for phase in ['public','private']:run('snapshots/candidate.py','verify',phase,name)
        compatible(q,'public',False,'panels')
        if name.endswith('-repair'):
            for variant in ['repeat-one','repeat-two']:
                for file in ['evaluate.py','private-browser.mjs','fixtures.mjs','harness.mjs','case-ids.json']:
                    assert sha(base/variant/file)==sha(base/'final-ui'/file)
                compatible(q,'private',False,variant)
        for file in ['progression','private_gate','continuation','activation','details','typed_trace','inspection']:
            run('review/'+file+'.py','verify',name)
        run('review/badges.py','verify','badges-v3',name)
        run('review/listing.py','verify','settled',name)
        run('comparisons/buffered.py','verify','review/scores/'+name)
        assert reference(q)==read(q/'snapshot-destination.json')
        assert observations(q)==read(q/'snapshot-inherited.json')

def pack():
    assert sha(prior)=='46c43ee298191ffba506fa485708816b7de518b1511ba18021951f6e4b49abe7'
    with zipfile.ZipFile(prior) as z:files={k:z.read(k) for k in z.namelist()}
    def add(p):
        if not p.is_file():return
        k=p.relative_to(root).as_posix();data=p.read_bytes()
        assert not re.search(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----\s+[A-Za-z0-9+/]{35}|gh[pousr]_[a-zA-Z0-9]{36}|github_pat_[a-zA-Z0-9_]{40}|npm_[A-Za-z0-9]{35}',data),k
        assert files.get(k,data)==data,k
        files[k]=data
    def include(d,patterns):
        for pat in patterns.split():
            for p in d.glob(pat):add(p)
    include(root,'READ-SNAPSHOTS-FIRST.md snapshots/*.py snapshots/*.json snapshots/*.md snapshots/*.sh snapshots/*5*.log snapshots/review/scores/reference/panels/*/*')
    include(base/'review/scores/reference','findings.json authored/*.json journeys/*/* final-ui/*/*')
    include(base,'undo-order/*.mjs undo-order/*.json undo-order/*.java upstream/*.json')
    include(base,'repeat-*/*.mjs repeat-*/*.py repeat-*/*.json agents/*/calm*context.log')
    for d in ['panels','edges','compatible','browser','storage','publication','publication-repair','authored','journeys','final-ui']:include(base/d,'*.mjs *.py *.json *.md *.sh *.java')
    for name in read(base/'runs.json'):
        q=here/'scores'/name
        include(q,'*.json *.md *.patch *.tsv *.sha256 *.log *.txt results/*.json retro/receipts/*.json retro/results/*.json harness/*.mjs harness/java_tests.py guided/*/* trace/*.json continuation/review.json')
        include(base/'adjusted/review/scores'/name,'*.json guided/*/*')
        include(here/'origin/results'/Path((q/'destination.log').read_text().strip().split('OUTPUT ')[-1]).name,'report.json raw.json')
        for variant in ['inspection2-with','inspection2-without','settled','badges-v3','details','activation3']:
            include(q/variant,'*.json instruments/*.mjs evidence/*/* harness/*.mjs results/*.json')
        include(q,'authored/*.json restored-cli/receipt.json restored-cli/harness/*.mjs restored-cli/results/*.json')
        for variant in ['snapshot','compatible','edges','panels','journeys','final-ui','repeat-one','repeat-two']:include(q/variant,'*/*')
        for folder in (q,q/'limits',q/'catalogue',q/'replacement',*(q/'boundary').iterdir(),*(q/'continuation').iterdir()):
            include(folder,'instruments/*.mjs evidence/*/*')
        include(root/'comparisons/buffered/review/scores'/name,'instruments/*.mjs evidence/*/* score.json')
        report=read(q/'snapshot-inherited.json')
        for record in [*report['suites'].values(),*report['reading'],report['offers'],report['namespace-final'],report['availability']]:
            include((here/record['file']).parent,'*.json *.txt *.png')
        include(Path((q/'companion.log').read_text().strip()),'sources/* replay.json')
    files['snapshots.sha256']=''.join(f'{digest(v)}  {k}\n' for k,v in sorted(files.items())).encode()
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        dest=Path(tmp)/'hub-assurance-through-snapshots.zip'
        with zipfile.ZipFile(dest,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=3) as z:
            for k,v in sorted(files.items()):z.writestr(k,v)
        with zipfile.ZipFile(dest) as z:z.extractall(tmp)
        subprocess.run([sys.executable,'-B','snapshots/archive.py','verify'],cwd=tmp,check=True)
        print(len(files),dest.stat().st_size,sha(dest));dest.replace(out/dest.name)

if __name__=='__main__':
    if sys.argv[1]=='pack':pack()
    else:verify()
