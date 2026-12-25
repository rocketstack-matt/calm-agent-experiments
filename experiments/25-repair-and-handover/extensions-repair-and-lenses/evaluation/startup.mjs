import {fixture,seed,queue,ext,ns,read,root,packet,sha} from './fixture.mjs';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

for(const name of ['base','lab'])await fixture(name,async f=>{
  const {check,boot,signing}=f;
  await seed(f);
  await boot(null,{},async({http,tools,call})=>{
    const catalogue=await http(ext);
    check('discovery.install.builtins',catalogue.status,name==='base'?404:200);
    if(name==='lab')check('discovery.catalogue.views',catalogue.data.values.map(x=>x.id),['control-evaluation','deployment']);
    check('regression.mcp.no-external',(await tools()).some(t=>t.name.startsWith('ext_')),false);
    const model={nodes:[{'unique-id':'gateway','node-type':'service',name:'Gateway',description:'Entry'}],relationships:[]};
    const result=await http(ns+'/payments/architectures','alice','POST',{name:'Acceptance',description:'Browse example',architectureJson:JSON.stringify(model)});
    check('regression.publish',result.status,201);
    const url=new URL(result.headers.get('location'));
    const id=Number(url.pathname.split('/').at(-3));
    check('regression.browse',(await http(url.pathname,'reader')).data,model);
    check('regression.browse.refusal',(await http(url.pathname,'outsider')).status,403);
    const response=await call('getArchitecture',{namespace:'payments',architectureId:id,version:'1.0.0'},'reader');
    check('regression.browse.mcp',JSON.parse(response.content[0].text),model);
  });
  if(name==='base')return;
  for(const [key,rule] of Object.entries(read('1-framework.spec.json').checks)){
    for(const [file,digest] of Object.entries(rule.files??{}))check('release.fixture.'+key+'.'+file,sha(readFileSync(packet+'/'+file)),digest);
  }
  for(const path of ['cli/README.md','docs/docs/calm-cli/hub.md','docs/docs/tutorials/advanced/hub-extension.md']){
    check('release.docs.'+path,readFileSync(root+'/lab/'+path,'utf8').includes('calm hub ext'),true);
  }
  const pack=JSON.parse(execFileSync('npm',['pack','--dry-run','--json','--ignore-scripts','--workspace','cli'],{cwd:root+'/lab',encoding:'utf8'}));
  check('release.cli-entry',pack[0].files.some(x=>x.path==='dist/index.js'&&x.size>0),true);
  const backend='calm.extensions."queue".backend-url';
  const config={...signing,[backend]:'http://127.0.0.1:1','calm.mcp.enabled':false};
  const invalid=[
    ['install.unknown-field',m=>m.unknown=true,/unknown/i],['install.id',m=>m.id='other',/folder name/i],
    ['install.version',m=>m.hubApi=100,/hubApi/],['install.unresolved',m=>m.contributes.screen[0].route='absent',/absent/],
    ['routes.namespace',m=>m.routes[1].path='/teams/open',/\{namespace\}/],['routes.domain',m=>m.routes[1].scope='domain_read',/\{domain\}/],
    ['routes.ambiguity',m=>m.routes.push({id:'second',method:'GET',path:'/teams/fixed/{other}',scope:'authenticated'}),/neither takes priority/],
    ['routes.command',m=>delete m.commands.request.input.properties.namespace,/required property/],
    ['routes.name-limit',m=>m.commands['a'.repeat(55)]=m.commands.request,/longer than 64/],
    ...['screen','landing-card','designer-tab','detail-panel'].map(slot=>['routes.'+slot,m=>m.contributes[slot]=[{id:'invalid',title:'Invalid',route:'submit'}],/GET route/]),
    ['settings.no-backend',()=>{},/backend-url must be set/,signing],['settings.no-keys',()=>{},/private-key-location must be set/,{[backend]:config[backend]}],
    ['settings.http',()=>{},/backend-url must use https/,{...config,[backend]:'http://test.invalid'}],
    ['settings.auth',()=>{},/allow-without-auth/,{...config,'calm.auth.enabled':false}],
    ['settings.ttl',()=>{},/ttl-seconds/,{...config,'calm.extensions.identity.ttl-seconds':301}]
  ];
  for(const [id,mutate,pattern,props] of invalid){
    const m=structuredClone(queue);mutate(m);const logs=await boot(m,props??config);
    const diagnostic=logs.split('\n').find(s=>s.includes('Caused by:')&&pattern.test(s));
    const matched=!!diagnostic&&(id.startsWith('settings')||diagnostic.includes('extension.json'));
    check('discovery.'+id,matched,true);
    if(!matched)console.log(id,logs.split('\n').filter(s=>s.includes('Caused by:')||s.includes('Unexpected startup')).slice(-3));
  }
  const duplicate=await boot({...queue,id:'deployment'},config,null,'deployment');
  check('discovery.install.duplicate',duplicate.includes("extension id 'deployment' is declared by more than one manifest"),true);
  await boot(queue,{...config,'calm.auth.enabled':false,'calm.extensions.allow-without-auth':true,'calm.extensions."queue".allow-http':true,[backend]:'http://example.invalid'},async({http})=>{
    check('discovery.settings.opt-in',(await http(ext)).data.values.map(m=>m.id),['control-evaluation','deployment','queue']);
  });
},name+'-startup');
