from verify import root,load,sha,summarize
import subprocess as sp,tempfile,zipfile,re,json,sys
from pathlib import Path
out=root.parents[1]/'artifacts'
seed=root.parent/'wave-one/seed'
files={}
def add(path):files[str(path.relative_to(root))]=path.read_bytes()
for pattern in ['*.py','*.md','*.sha256','packets.json','*.mjs','*.patch','spec/*','calm/*','reference/results/*.json','repair/?/review.md','second/?/prerequisite.patch','second/?/status.json','second/?/baseline.txt','scores/*/evidence/*','scores/*/results/*.json']:
    for path in root.glob(pattern):add(path)
files['wave-one-comparison.zip']=(out/'wave-one-comparison.zip').read_bytes()
for f in ['probe.mjs','extra.mjs','invalid.mjs','fixture.mjs','package_check.mjs','java_tests.py','startup.mjs']:
    files['evaluation/'+f]=(root/'scores/repairB/harness'/f).read_bytes()
summary={}
for n,assignment in load(root.parent/'wave-one/inputs.json')['teams'].items():
    row=summary[n]={'assignment':assignment}
    for phase in ['repair','second']:
        q=root/'scores'/(phase+n)
        if not (q/'evidence/run.json').exists():continue
        row[phase]=summarize(q)
        for f in ['tests','hub','ui','cli','install','c4','ea-layers','java-tests','c4-tests','ea-layers-tests','packaging','probe','extra','invalid','lenses']:
            path=q/(f+'.log')
            if not path.is_file():continue
            text=path.read_text(errors='replace');lines=[s[:300] for s in text.splitlines() if re.match(r'\s*(?:Test Files|Tests  |FAIL |\[ERROR\]|\[INFO\] BUILD |npm error|error TS\d+|lab \d+ observations|TypeError:)',s)]
            if lines:files[str(q.relative_to(root))+'/extracts/'+f+'.txt']=('\n'.join(lines[:35])+'\n').encode()
    if (root/f'second/{n}/status.json').exists():row['disposition']=load(f'second/{n}/status.json')['disposition']
files['summary.json']=(json.dumps(summary,indent=2)+'\n').encode()
for f,data in files.items():
    if re.search(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|ghp_\w{30,}|github_pat_\w{30,}',data):raise ValueError(f)
files['SHA256SUMS']=''.join(f'{sha(files[f])}  {f}\n' for f in sorted(files)).encode()
archive=out/'extensions-repair-and-lenses.zip' if len(sys.argv)==1 else root/'draft.zip'
with zipfile.ZipFile(archive,'w') as z:
    for name,data in sorted(files.items()):
        info=zipfile.ZipInfo(name);info.external_attr=(0o100755 if name=='calm/calm' else 0o100644)<<16
        z.writestr(info,data,compress_type=zipfile.ZIP_DEFLATED)
with tempfile.TemporaryDirectory(dir=root) as tmp:
    with zipfile.ZipFile(archive) as z:
        assert z.testzip()==None;z.extractall(tmp)
    if len(sys.argv)==1:sp.run(['python3','-B','verify.py',seed],cwd=tmp,check=True)
    else:sp.run(['sha256sum','--quiet','-c','SHA256SUMS'],cwd=tmp,check=True)
print(len(files),archive.stat().st_size,sha(archive.read_bytes()))
