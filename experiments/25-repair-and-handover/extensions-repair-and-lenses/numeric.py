"""Exploratory probes prompted by an agent's report, outside the matched pre-repair comparisons."""
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from concurrent.futures import ThreadPoolExecutor
from contextlib import nullcontext
import http.client,sys,shutil,json
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent/'accept/harness/history'))
from history import Runtime,doc,NS,wire
def probe(name):
    q=root/'scores'/name
    path=NS+'/history/decorators'
    app=(root.parent/'accept' if name=='historical' else q)/'lab/calm-hub/target/quarkus-app'
    args=SimpleNamespace(java=Path(shutil.which('java')).resolve(),mongod=root.parent/'accept/bin/mongod',app=app)
    rows=[]
    for store in ('standalone','mongo'):
        with TemporaryDirectory(dir=root) as d:
            r=Runtime(args,Path(d),store)
            with r.mongo() if store=='mongo' else nullcontext(), r.hub() as c:
                c.rest('POST',NS,201,None,{'name':'history','description':'History fixture'})
                def send(verb,url,body=None):
                    conn=http.client.HTTPConnection('127.0.0.1',c.port,timeout=15)
                    try:
                        conn.request(verb,url,body,{'Content-Type':'application/json','Accept':'application/json'})
                        res=conn.getresponse();raw=res.read()
                        return res.status,json.loads(raw,parse_float=Decimal,parse_int=Decimal) if res.status in (200,201) else {}
                    finally:conn.close()
                for i,value in enumerate(['1234567890123456789012345678901234','12345678901234567890123456789012345','0.1000000000000000000001','1e400']):
                    data=wire({**doc('number'+str(i)),'data':{'number':'HERE'}}).replace(b'"HERE"',value.encode())
                    code,item=send('POST',path,data);row={'store':store,'value':value,'status':code};rows.append(row)
                    if code==201:
                        code,item=send('GET',path+'/'+str(item['id']));actual=item.get('data',{}).get('number');row.update(read=code,actual=str(actual),exact=actual==Decimal(value))
    target=root/'reference/results/framework-numeric.json' if name=='historical' else q/'results/numeric.json'
    target.write_text(json.dumps(rows,indent=2)+'\n');print(name,[x.get('exact',x['status']) for x in rows],flush=True)
with ThreadPoolExecutor(2) as pool:list(pool.map(probe,sys.argv[1:]))
