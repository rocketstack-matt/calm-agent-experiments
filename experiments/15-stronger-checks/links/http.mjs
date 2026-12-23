import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
const base=resolve(process.env.CANVAS_RUNS||'sandbox/canvas-test'), lab=import.meta.dirname;
const [key]=process.argv.slice(2),root=join(base,'check-'+key);
const mode=process.env.MODE||'desktop';
const desktop=JSON.parse(fs.readFileSync(join(lab,process.env.EQUIVALENT?'equivalent-'+mode:mode,key+'.json')));
const snapshot=fs.readdirSync(join(root,'sandbox')).find(d=>d.startsWith('native-')&&Boolean(JSON.parse(fs.readFileSync(join(root,'sandbox',d,'project/shop.architecture.json'))).metadata)===(mode==='layout'));
const doc=JSON.parse(fs.readFileSync(join(root,'sandbox',snapshot,'project/shop.architecture.json'),'utf8').replace('OnDiskShop','UnsavedShop'));
const results={key,doc};
for(const [name,service,params] of [['C4','c4','level=context'],['Layers','ea-layers','view=layered']]){
 const ws='calm-hub-extensions/'+service;
 const prefix=fs.readFileSync(join(base,'base',ws,'src/server.spec.ts'),'utf8').split("describe('")[0];
 const out=join(root,'sandbox',name+'.json');
 const src=join(root,ws,'src/Compare.spec.ts');
 fs.writeFileSync(src,prefix+`\nimport {writeFileSync} from 'node:fs';
 it('exposes the same input over HTTP',async()=>{
  const res=await post('/lens/finos/architectures/7?version=1.0.0&${params}', JSON.stringify({hubApi:0,document:${JSON.stringify(doc)}}));
  expect(res.status).toBe(200);
  writeFileSync(${JSON.stringify(out)}, JSON.stringify(await res.json()));
 });\n`);
 try{
  execFileSync('npm',['test','-w',ws,'--','Compare.spec.ts','--maxWorkers=1'],{cwd:root,stdio:'pipe',env:{...process.env,npm_config_offline:'true',GOMAXPROCS:'2',RAYON_NUM_THREADS:'2'}});
  const response=JSON.parse(fs.readFileSync(out)), local=desktop.views[name]?.replies?.at(-1);
  results[name]={response,equal:local?isDeepStrictEqual(local,response):null,graph:local?isDeepStrictEqual(local.graph,response.graph):null};
 }catch(e){fs.writeFileSync(out+'.log',e.stdout+'\n'+e.stderr);results[name]={error:'Check '+name+'.json.log'}}
 finally{fs.unlinkSync(src)}
}
const folder=process.env.EQUIVALENT?'http-equivalent-'+mode:mode==='desktop'?'http':'http-'+mode;
fs.mkdirSync(join(lab,folder),{recursive:true});
fs.writeFileSync(join(lab,folder,key+'.json'),JSON.stringify(results,null,2)+'\n');
console.log(key,...['C4','Layers'].map(k=>[results[k].equal,results[k].graph,results[k].error].join(':')));
