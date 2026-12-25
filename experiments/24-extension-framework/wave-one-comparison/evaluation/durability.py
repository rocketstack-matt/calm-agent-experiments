"""Supplementary public-interface checks. No dependency on the submitted storage layout."""
from pathlib import Path
from contextlib import nullcontext
from types import SimpleNamespace
from tempfile import TemporaryDirectory
from concurrent.futures import ThreadPoolExecutor
import sys, json, shutil
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent/'accept/harness/history'))
from runtime import Runtime,wire,NS
from history import doc,KNOWN,MIB,Trial

def run(name):
    q=root/'scores'/name
    args=SimpleNamespace(java=Path(shutil.which('java')).resolve(),mongod=root.parent/'accept/bin/mongod',app=q/'lab/calm-hub/target/quarkus-app')
    report=[]
    for mode in ('standalone','mongo'):
        def check(key,value,expected):
            row=dict(store=mode,id=key,actual=value,expected=expected,passed=value==expected)
            if not row['passed']:print(name,mode,key,str(value)[:100],flush=True)
            report.append(row)
        with TemporaryDirectory(dir=q) as tmp:
            r=Runtime(args,Path(tmp),mode)
            with r.mongo() if mode=='mongo' else nullcontext():
                with r.hub() as c:
                    c.rest('POST',NS,201,None,{'name':'history','description':'History fixture'})
                    c.rest('POST',NS+'/history/user-access',201,None,{'username':'both','permission':'write'})
                with r.hub(auth=True) as c:
                    t=Trial(c,'history','REST')
                    simple={**doc('example'),'data':{'state':'new'}}
                    code,old,_=t.call(simple,None,'both')
                    check('create',code,201)
                    if code!=201:continue
                    uid=old['id']; url=f'/{uid}'
                    initial=t.get(url)
                    code,_,_=t.call({**simple,'data':False},uid,'both')
                    check('in-place',code,200)
                    before=t.get(url)
                    check('before', [before.get('data') is False, bool(before.get('creationDateTime')) and before.get('creationDateTime')==initial.get('creationDateTime'),before.get('updateDateTime','')>initial.get('updateDateTime','')],[True]*3)
                    code,new,_=t.call({**simple,'type':'sealed'},uid,'both')
                    check('replace',code,201)
                    if code!=201:continue
                    head=new['id']; current=t.get(f'/{head}')
                    for channel in ['REST','MCP']:
                        t.channel=channel
                        for key,val in {'creationDateTime':None,'supersedes':None,'supersededBy':None,'supersededDateTime':None,'updateDateTime':None,'target':[1],'type':False,'unique-id':False,'applies-to':[None],'target-type':'wrong'}.items():
                            check(f'{channel}.refuse.{key}',t.call({**simple,key:val},None,'both')[0],400 if channel=='REST' else 'tool-error')
                        bad={**simple,'$schema':KNOWN,'target-type':['bad'+str(i) for i in range(26)]}
                        code,detail,_=t.call(bad,None,'both')
                        check(channel+'.schema',code,400 if channel=='REST' else 'tool-error')
                        report[-1]['detail']=str(detail)[:3500]
                        large={**simple,'data':{'pad':'€'}}
                        large['data']['pad']+='a'*(MIB-len(wire(large)))
                        for n,expect in [(MIB,201 if channel=='REST' else 'ok'),(MIB+1,413 if channel=='REST' else 'tool-error')]:
                            assert len(wire(large))==n
                            check(channel+'.'+str(n),t.call(large,None,'both')[0],expect)
                            large['data']['pad']+='x'
                with r.hub(auth=True) as c:
                    t=Trial(c,'history','REST')
                    def chain(i):
                        code,body,_=c.request('GET',t.url+f'/{i}/history','both',None)
                        if code!=200:return []
                        return body if isinstance(body,list) else body.get('values',[])
                    a,b=chain(uid),chain(head)
                    check('restart.chain',[x.get('id') for x in a],[head,uid])
                    check('restart.either',a==b and bool(a),True)
                    old=t.get(url)
                    check('restart.old',[old.get('data') is False,old.get('updateDateTime')==before.get('updateDateTime')],[True,True])
                    check('restart.new',t.get(f'/{head}'),current)
                    check('restart.stale',t.call(simple,uid,'both')[0],409)
    (q/'results/durability.json').write_text(json.dumps(report,indent=2)+'\n')
    print(name,len(report),'observations',flush=True)
with ThreadPoolExecutor(3) as pool:list(pool.map(run,sys.argv[1:]))
