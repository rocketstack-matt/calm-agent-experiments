from pathlib import Path
from types import SimpleNamespace
from tempfile import TemporaryDirectory
from concurrent.futures import ThreadPoolExecutor
import json, shutil, sys
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent/'accept/harness/history'))
from history import github,Runtime
def check(name):
    q=root/'scores'/name
    args=SimpleNamespace(java=Path(shutil.which('java')).resolve(),app=q/'lab/calm-hub/target/quarkus-app')
    e={}
    with TemporaryDirectory(dir=q) as d:
        try:github(Runtime(args,Path(d),'github'),e)
        except Exception as err:e['interrupted']=str(err)[:250]
    (q/'results/git.json').write_text(json.dumps(e,indent=2)+'\n')
    print(name,e.get('interrupted','ok'))
with ThreadPoolExecutor(2) as pool:list(pool.map(check,sys.argv[1:]))
