"""Use a local test Hub, a temporary Nitrite store and fixture identities only."""
from pathlib import Path
from types import SimpleNamespace
import json, sys, tempfile

home = Path(__file__).resolve().parents[1]
lab = home.parent / 'accept'
sys.path.insert(0, str(lab / 'harness/history'))
from runtime import Runtime, NS

args = SimpleNamespace(java=Path(sys.argv[1]).resolve(), app=lab/'lab/calm-hub/target/quarkus-app')
payload = json.loads((home/'samples/reference/evaluation.json').read_text())
endpoint = NS + '/verification/decorators'
events = []
with tempfile.TemporaryDirectory(dir=home.parent) as root:
    r = Runtime(args, Path(root), 'standalone')
    with r.hub() as c:
        c.rest('POST', NS+'/GLOBAL/user-access', 201, None, {'username':'root','permission':'admin'})
        c.rest('POST', NS, 201, None, {'name':'verification','description':'Local fixture'})
        for user in ['compliance','ci','developer']:
            c.rest('POST', NS+'/verification/user-access', 201, None, {'username':user,'permission':'write'})
    java = r.java
    for writers, expected in [('compliance',[403,201]), ('compliance,ci',[201,403])]:
        r.java = java + ['-Dcalm.decorators.reserved."control-evaluation".writers='+writers]
        with r.hub(auth=True) as c:
            for user, code in zip(['ci','compliance' if writers=='compliance' else 'developer'],expected):
                payload['unique-id']='trial-'+user+'-'+str(len(events))
                status, data, _ = c.request('POST',endpoint,user,payload)
                print(writers,user,status,str(data)[:110],flush=True)
                assert status == code
                if status == 403:
                    assert 'reserved' in str(data)
                else:
                    stored = c.rest('GET',endpoint+'/'+str(data['id']),200,user)[0]
                    assert stored['data']==payload['data']
                events.append(dict(writers=writers,principal=user,http=status,readBack=status==201))
(home/'writer-check.json').write_text(json.dumps(events,indent=2)+'\n')
