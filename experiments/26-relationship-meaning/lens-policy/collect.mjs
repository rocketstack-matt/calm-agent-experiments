import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { setTimeout as pause } from 'node:timers/promises';
import Ajv from 'ajv/dist/2020.js';
import {checkIntent,control,digest,findings,read,spec} from './check.mjs';
process.chdir(import.meta.dirname);
const valid=new Ajv({strict:false,validateFormats:false}).addSchema(read('schemas/v2-blocks.schema.json')).compile(read('schemas/v2-lens.schema.json'));
const save=(file,value)=>writeFileSync(file,JSON.stringify(value,null,2)+'\n');
checkIntent(read('repair.intent.json'));
for(const name of ['reference','A','C','E','F']){
  const root='../extensions-next/'+(name==='reference'?'reference':'scores/second'+name);
  const dir=root+'/lab/calm-hub-extensions/ea-layers';
  const build=name==='reference'?{commit:'47b21ce1b7119a572396269a71bca2251fcd7bf8'}:{tree:read(root+'/evidence/run.json').tree,patch:digest(root+'/evidence/candidate.patch')};
  const report={name,build,provider:digest(dir+'/dist/main.js'),architecture:digest('hub.architecture.json'),suite:digest('layers.spec.json'),responses:{}};
  const s=createServer();s.listen(0,'127.0.0.1');await once(s,'listening');
  const port=s.address().port;s.close();await once(s,'close');
  const url=`http://127.0.0.1:${port}`;
  const p=spawn(process.execPath,['dist/main.js'],{cwd:dir,env:{PATH:process.env.PATH,HOST:'127.0.0.1',PORT:String(port),CALM_OPEN_ACCESS:'true'},stdio:['ignore','ignore','inherit']});
  try{
    const deadline=Date.now()+15000;
    while(true){
      try{await fetch(url+'/health',{signal:AbortSignal.timeout(500)});break}
      catch(e){if(p.exitCode!==null||Date.now()>deadline)throw e;await pause(50)}
    }
    for(const [id,{given}] of Object.entries(spec.cases)){
      const r=await fetch(`${url}/lens/payments/architectures/3?version=1.0.0&view=${given.view}`,{
        method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(8000),
        body:JSON.stringify({hubApi:0,document:given.document,linked:{},conventions:{}})});
      const data=await r.json();report.responses[id]={status:r.status,valid:valid(data),data};
    }
  }finally{if(p.exitCode===null)p.kill()}
  const path=`results/${name}.json`;save(path,report);
  const errors=findings(report);
  const evaluation={$schema:read('schemas/control-evaluation.decorator.standard.json').$id,
    'unique-id':'layers-meaning-'+name+'-'+digest(path).slice(0,12),type:'control-evaluation','target-type':['architecture'],target:['hub.architecture.json'],
    'applies-to':['ea-layers',control['attached-to']],data:{control,status:errors.length?'not-met':'met','evaluated-at':new Date().toISOString(),
      engine:{name:'layers-meaning-example',version:'1','policy-sha256':digest('check.mjs')},'report-uri':path,'report-sha256':digest(path),
      ...errors.length?{findings:errors}:{}}};
  save(name+'.evaluation.json',evaluation);
  console.log(name,'schema valid',Object.values(report.responses).filter(r=>r.valid).length,'different',Array.from(new Set(errors.map(e=>e.check))));
}
