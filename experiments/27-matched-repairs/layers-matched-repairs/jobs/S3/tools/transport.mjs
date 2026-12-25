import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {setTimeout as pause} from 'node:timers/promises';
import {readFileSync} from 'node:fs';
import Ajv from 'ajv/dist/2020.js';
const schema=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)));
const valid=new Ajv({strict:false,validateFormats:false}).addSchema(schema('v2-blocks.schema.json')).compile(schema('v2-lens.schema.json'));
export async function observe(dir,cases){
 const s=createServer();s.listen(0,'127.0.0.1');await once(s,'listening');
 const port=s.address().port;s.close();await once(s,'close');
 const url=`http://127.0.0.1:${port}`;
 const p=spawn(process.execPath,['dist/main.js'],{cwd:dir,env:{PATH:process.env.PATH,HOST:'127.0.0.1',PORT:String(port),CALM_OPEN_ACCESS:'true'},stdio:['ignore','ignore','inherit']});
 const responses={};
 try{
  const deadline=Date.now()+12000;
  while(true){try{await fetch(url+'/health',{signal:AbortSignal.timeout(500)});break}catch(e){if(p.exitCode!==null||Date.now()>deadline)throw e;await pause(50)}}
  for(const [id,{given}] of Object.entries(cases)){
   const r=await fetch(`${url}/lens/payments/architectures/3?version=1.0.0&view=${given.view}`,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(5000),body:JSON.stringify({hubApi:0,document:given.document,linked:{},conventions:{}})});
   const data=await r.json();responses[id]={status:r.status,valid:valid(data),data};
  }
 }finally{if(p.exitCode===null)p.kill()}
 return responses;
}
