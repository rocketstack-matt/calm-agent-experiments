from pathlib import Path
from contextlib import nullcontext
from types import SimpleNamespace
from tempfile import TemporaryDirectory
from concurrent.futures import ThreadPoolExecutor
import sys, json, shutil
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent/'accept/harness/history'))
from runtime import Runtime,wire,NS
from history import doc

def run(name):
    q=root/'scores'/name
    args=SimpleNamespace(java=Path(shutil.which('java')).resolve(),mongod=root.parent/'accept/bin/mongod',app=q/'lab/calm-hub/target/quarkus-app')
    report={}
    for mode in ('standalone','mongo'):
        result=report[mode]={}
        with TemporaryDirectory(dir=q) as tmp:
            r=Runtime(args,Path(tmp),mode)
            with r.mongo() if mode=='mongo' else nullcontext():
                path=NS+'/history/decorators'
                with r.hub() as c:
                    c.rest('POST',NS,201,None,{'name':'history','description':'History fixture'})
                    for u in ['first','second','both','other']:
                        c.rest('POST',NS+'/history/user-access',201,None,{'username':u,'permission':'write'})
                    c.rest('POST',NS+'/GLOBAL/user-access',201,None,{'username':'root','permission':'admin'})
                with r.hub(auth=True) as c:
                    def send(verb,suffix='',body=None,user='both'):return c.request(verb,path+suffix,user,body)[:2]
                    def rows(x):return x if isinstance(x,list) else x.get('values',[]) if isinstance(x,dict) else []
                    def body(uid,typ='plain',**data):return {**doc(uid,typ),'data':data or {'label':uid}}
                    for label,value in [('plain',{'tags':[False,1,'x']}),('integer',{'number':1234567890123456789012345678901234}),('nested',{'nested':[{'$numberInt':'003'}]}),('combined',doc('open','sealed')['data'])]:
                        code,item=send('POST','',body(label,**value)); row=result[label]={'status':code}
                        if code==201:
                            code,item=send('GET','/'+str(item['id']));row.update(read=code,data=item.get('data'),exact=wire(item.get('data'))==wire(value))
                    res=result['transition']={}
                    code,item=send('POST','',body('start','sealed'));res['create']=code
                    if code!=201:continue
                    old=item['id'];url='/'+str(old)
                    for user in ['first','second']:
                        res['only-'+user]=send('PUT',url,body('middle','locked'),user)[0]
                    code,item=send('PUT',url,body('middle','locked'));res['switch']=code
                    if code!=201:continue
                    mid=item['id'];res['stale']=send('PUT',url,body('stale','sealed'))[0]
                    def write(user):return c.tool(user,'updateDecorator','history',decoratorId=mid,decoratorJson=wire(body('end')).decode())[0]
                    res['unauthorized-exit']=write('first');res['exit']=write('both')
                    code,chain=send('GET',url+'/history');res['history']=code
                    items=rows(chain);res['ids']=[x.get('id') for x in items];res['data']=[x.get('decorator',x).get('data') for x in items]
                    res['list']=rows(send('GET')[1]);res['old']=send('GET',url)[1].get('data')
                    m=c.rpc('both','tools/call',{'name':'getDecoratorHistory','arguments':{'namespace':'history','decoratorId':old}}).get('result',{})
                    res['mcp-history']='ok' if not m.get('isError') and (m.get('structuredContent') or m.get('content')) else 'missing'
                    res['mcp-body']=m
                    res['delete-denied']=send('DELETE',url)[0];res['delete-root']=send('DELETE',url,user='root')[0]
                    res['deleted']=[send('GET','/'+str(i))[0] for i in res['ids']]
    (q/'results/stores.json').write_text(json.dumps(report,indent=2)+'\n')
    for k,s in report.items():print(name,k,[(p,r.get('status'),r.get('exact')) for p,r in s.items() if p!='transition'],{p:v for p,v in s['transition'].items() if p!='mcp-body'},flush=True)
with ThreadPoolExecutor(3) as pool:list(pool.map(run,sys.argv[1:]))
