import {fixture,queue,root,ext} from './fixture.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const name=process.argv[2],report={};
const backend='calm.extensions."queue".backend-url';
const ttl={A:'identity-ttl-seconds',B:'assertion-ttl-seconds',C:'assertion-ttl-seconds',E:'token-ttl',F:'identity-lifetime-seconds',reference:'identity.ttl-seconds'};
const probe=readFileSync(root+'/harness/probe.mjs','utf8');
const keys=Function('name','return '+probe.slice(probe.indexOf('function keys('),probe.indexOf('async function browser(')))(name);
const historical=readFileSync(root+'/harness/startup.mjs','utf8');
await fixture('lab',async({signing:original,boot,check})=>{
  const signing=keys(original),config={...signing,[backend]:'http://127.0.0.1:1','calm.mcp.enabled':false};
  const cases=Function('config','signing','backend',historical.slice(historical.indexOf('const invalid='),historical.indexOf('for(const [id,mutate'))+'return invalid;')(config,signing,backend);
  const valid=await boot(queue,config);
  const ready=valid==='Unexpected startup success';
  const explain=logs=>logs.split('\n').filter(l=>l.includes('Caused by:')).map(l=>l.slice(0,280));
  report.valid=explain(valid);check('queue.start',ready,true);
  if(!ready)return;
  for(const [id,mutate,pattern,originalProps,folder] of cases){
    const m=structuredClone(queue);mutate(m);
    const props=id==='settings.ttl'?{...config,['calm.extensions.'+ttl[name]]:name==='E'?'301s':301}:originalProps??config;
    const logs=await boot(m,props,null,folder);
    report[id]=explain(logs);check(id,logs!=='Unexpected startup success'&&!!report[id].length,true);
  }
},'startup-probes');
writeFileSync(root+'/results/startup-reasons.json',JSON.stringify(report,null,2));
