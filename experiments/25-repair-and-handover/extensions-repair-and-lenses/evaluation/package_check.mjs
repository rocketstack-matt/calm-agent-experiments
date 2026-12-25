import {cpSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fixture,root,sha,jar,ext,serve,seed,ns} from './fixture.mjs';

const lab=root+'/lab', stage=root+'/packaged';
mkdirSync(stage);
for(const name of ['.nvmrc','package.json','.mvn','mvnw','pom.xml','calm-hub']){
  cpSync(lab+'/'+name,stage+'/'+name,{recursive:true,filter:path=>path!==lab+'/calm-hub/target'});
}
cpSync(lab+'/calm-hub/target/calm-schemas',stage+'/calm-hub/target/calm-schemas',{recursive:true});
cpSync(lab+'/calm-hub-ui/build',stage+'/calm-hub/src/main/resources/META-INF/resources',{recursive:true});
const run=(cmd,args,cwd=stage)=>execFileSync(cmd,args,{cwd,encoding:'utf8',maxBuffer:5e6});
run('./mvnw',['-B','-ntp','-f','calm-hub/pom.xml','-Pserver-only','-Dquarkus.profile=proxy-auth','-Dmaven.test.skip=true','package']);
const [packed]=JSON.parse(run('npm',['pack','--ignore-scripts','--workspace','cli','--json','--pack-destination',stage],lab));
const install=stage+'/consumer';mkdirSync(install);writeFileSync(install+'/package.json','{"private":true}');
run('npm',['install','--prefix',install,'--ignore-scripts','--no-audit','--no-fund','--prefer-offline',stage+'/'+packed.filename],install);
const bin=install+'/node_modules/.bin/calm';
const files=run('jar',['tf',jar('packaged')]).split('\n');
const js=readFileSync(lab+'/calm-hub-ui/build/index.html','utf8').match(/src="\/(assets\/[^"/]+\.js)"/)[1];
await fixture('packaged',async f=>{const {boot,check,work}=f; await seed(f);
  check('release.cli-contents',sha(readFileSync(bin)),sha(readFileSync(lab+'/cli/dist/index.js')));
  const contents=['resources/index.html','resources/'+js];
  check('release.jar',contents.filter(f=>!files.includes('META-INF/'+f)),[]);
  for(const version of ['1.0','1.1','1.2','1.3']){
    const file=version+'/meta/calm.json';
    check('release.schemas.'+version,sha(run('unzip',['-p',jar('packaged'),'META-INF/calm-schemas/'+file])),sha(readFileSync(lab+'/calm-hub/target/calm-schemas/release/'+file)));
  }
  await boot(null,{},async({origin,http,tools,call})=>{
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

    const page=await http('/'), asset=await http('/'+js);
    check('release.bundled-ui',[page.status,page.text.includes(js),asset.status,sha(asset.text)],[200,true,200,sha(readFileSync(lab+'/calm-hub-ui/build/'+js))]);
    const proxy=await serve(async(req,res)=>{
      const r=await fetch(origin+req.url,{headers:{'Remote-User':'reader'}});res.writeHead(r.status,{'Content-Type':'application/json'}).end(await r.text());
    });
    try{
      const {promisify}=await import('node:util'),{execFile}=await import('node:child_process');
      const cat=(await http(ext)).data;
      const manifests=Array.isArray(cat)?cat:cat.values??[];
      const views=manifests.flatMap(x=>x.contributes?.['decorator-views']??[]);
      check('release.built-in-views',views.map(x=>x.match?.type).sort(),['control-evaluation','deployment']);
      const ids=manifests.map(x=>x.id);
      const {stdout,code}=await promisify(execFile)(bin,['hub','extensions','list','-c',proxy.url],{cwd:install,env:{PATH:process.env.PATH,HOME:work},timeout:20000}).catch(e=>e);
      check('release.installed-cli',[code??0,ids.every(id=>stdout.includes(id))],[0,true]);
    }finally{proxy.close()}
  });
});
