// Supplementary: vary only the reader's grant to a namespace hosting the parent C4 mapping.
import { readFileSync, writeFileSync } from 'node:fs';
import manifest from './spec/c4.extension.json' with {type:'json'};
import notation from './spec/c4.notation.json' with {type:'json'};

const name=process.argv[2], base=import.meta.dirname;
const here=base+'/'+(name==='reference'?name:'scores/'+name);
const {fixture,seed,serve,ns,ext}=await import(here+'/harness/multi.mjs');
const probe=readFileSync(base+'/../wave-one/probe.mjs','utf8');
const keys=Function('name','return '+probe.slice(probe.indexOf('function keys('),probe.indexOf('async function browser(')))(name==='reference'?name:name.at(-1));
const calls=[];
const host=await serve(async(req,res,data)=>{
  calls.push(JSON.parse(data));
  res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({hubApi:0,kind:'graph',graph:{nodes:[]}}));
});
const node=(id,link)=>({'unique-id':id,'node-type':'service',name:id,description:id,...link?{details:{'detailed-architecture':link}}:{}});
const doc=(...nodes)=>({nodes,relationships:[]});
const convention=id=>({'unique-id':id,'node-types':{service:'container'}});
const parent=convention('parent');
const folder=ns+'/policies/user-access';
const origin='https://hub.example.test';
let parentLink,archId,childLink,child,local;
try {
  await fixture('lab',async f=>{
    const {boot,check,signing}=f;
    await seed(f);
    await boot(null,{'calm.auth.enabled':false},async({http})=>{
      async function add(path,body){
        const res=await http(path,'setup','POST',body);
        if(res.status!==201)throw Error(path+' '+res.status+' '+res.text.slice(0,300));
        return res.headers.get('location');
      }
      await add(ns,{name:'policies',description:'Conventions'});
      const wildcard=(await http(folder,'setup')).data.find(x=>x.username==='*');
      check('restrict',(await http(folder+'/'+wildcard.userAccessId,'setup','DELETE')).status,204);
      const mapping=(space,c)=>add(ns+'/'+space+'/conventions/c4-mapping',{name:c['unique-id'],description:'Schema mapping',conventionJson:JSON.stringify(c)});
      parentLink=origin+new URL(await mapping('policies',parent)).pathname;
      local={...convention('local'),extends:parentLink};
      const localPath=new URL(await mapping('payments',local)).pathname;
      check('default',(await http(ns+'/payments/conventions/c4-mapping/default','setup','PUT',{conventionId:Number(localPath.split('/').at(-3)),version:'1.0.0'})).status,200);
      const publish=async(label,d)=>origin+new URL(await add(ns+'/payments/architectures',{name:label,description:label,architectureJson:JSON.stringify(d)})).pathname;
      const grandchild=await publish('grandchild',doc(node('deep')));
      child=doc(node('one',grandchild));childLink=await publish('child',child);
      archId=(await publish('root',doc(node('a',childLink),node('b',childLink)))).split('/').at(-3);
    });
    const exercise=async(granted)=>{
      await boot({c4:[manifest,notation]},{...keys(signing),'calm.extensions."c4".backend-url':host.url},async({http})=>{
        const label=granted?'allowed':'denied';
        check(label+'.direct',(await http(new URL(parentLink).pathname,'reader')).status,granted?200:403);
        const n=calls.length;
        const res=await http(`${ext}/c4/api/lens/payments/architectures/${archId}?level=context&version=1.0.0`,'reader','POST',{});
        check(label+'.status',[res.status,calls.length-n],[200,1]);
        check(label+'.local',calls[n]?.conventions?.['c4-mapping']?.convention,local);
        check(label+'.linked',calls[n]?.linked,{[childLink]:child,...granted?{[parentLink]:parent}:{}});
      });
    };
    await exercise(false);
    await boot(null,{'calm.auth.enabled':false},async({http})=>{
      check('grant',(await http(folder,'setup','POST',{username:'reader',permission:'read'})).status,201);
    });
    await exercise(true);
  },'linked');
}finally{host.close();writeFileSync(here+'/results/linked-bodies.json',JSON.stringify(calls,null,2)+'\n')}
