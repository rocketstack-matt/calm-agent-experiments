// Supplementary only. Call the packaged providers directly, independently of Hub and UI.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { setTimeout as pause } from 'node:timers/promises';
import Ajv from './reference/lab/node_modules/ajv/dist/2020.js';
import blocks from './spec/v2-blocks.schema.json' with { type: 'json' };
import lens from './spec/v2-lens.schema.json' with { type: 'json' };

const valid = new Ajv({strict:false,validateFormats:false}).addSchema(blocks).compile(lens);
const node = (id, name, type) => ({'unique-id':id, 'node-type':type, name, description:name});
const call = (source, target) => ({'unique-id':'lookup', description:'Looks up a rate',
  'relationship-type':{connects:{source:{node:source},destination:{node:target}}}});
const nodes = [node('quote','Quote engine','service'),node('rates','Rates API','service')];
const cases = {forward:[call('quote','rates')],reverse:[call('rates','quote')],removed:[]};
const request = (nodes,relationships,conventions={}) => ({hubApi:0,document:{nodes,relationships},linked:{},conventions});
async function run(dir,provider,results) {
  const s=createServer();s.listen(0,'127.0.0.1');await once(s,'listening');
  const port=s.address().port;s.close();await once(s,'close');
  const url=`http://127.0.0.1:${port}`;
  const p=spawn(process.execPath,['dist/main.js'],{cwd:`${dir}/lab/calm-hub-extensions/${provider}`,
    env:{PATH:process.env.PATH,HOST:'127.0.0.1',PORT:String(port),CALM_OPEN_ACCESS:'true'},stdio:'inherit'});
  try {
    const deadline=Date.now()+15000;
    while(true){
      try { await fetch(url+'/health',{signal:AbortSignal.timeout(500)});break; }
      catch(e){if(p.exitCode!==null||Date.now()>deadline)throw e;await pause(50)}
    }
    async function send(param,variant,input){
      const response=await fetch(`${url}/lens/payments/architectures/3?version=1.0.0&${param}`,{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:AbortSignal.timeout(8000)});
      const data=await response.json();
      const record={provider,param,variant,input,status:response.status,valid:valid(data),data};results.push(record);
      const labels=new Map(data.graph?.nodes.map(n=>[n.id,n.label]));
      console.log(provider,param,variant,response.status,record.valid,JSON.stringify((data.graph?.edges??[]).map(e=>[labels.get(e.source),labels.get(e.target),e.tags,e.calm])),JSON.stringify(data.graph?.nodes.map(n=>n.tags)));
    }
    if(provider==='ea-layers'){
      for(const view of ['layered','application'])for(const [name,rels] of Object.entries(cases))await send('view='+view,name,request(nodes,rels));
    }else{
      for(const kind of ['person','software-system']){
        const mapping={'unique-id':'bank','node-types':{'bank:customer':kind,system:'software-system'}};
        const mappingData={namespace:'payments',conventionId:1,version:'1.0.0',inherited:false,convention:mapping};
        await send('level=context',kind,request([node('client','Client','bank:customer'),node('bank','Bank','system')],[call('client','bank')],{'c4-mapping':mappingData}));
      }
    }
  } finally {if(p.exitCode===null)p.kill()}
}
for(const name of process.argv.slice(2)){
  const dir=import.meta.dirname+'/'+(name==='reference'?name:'scores/'+name);
  const results=[];console.log(name);
  for(const provider of ['ea-layers','c4'])await run(dir,provider,results);
  writeFileSync(dir+'/results/semantics.json',JSON.stringify(results,null,2)+'\n');
}
