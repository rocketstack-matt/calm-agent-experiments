import fs from 'node:fs';
import {join,resolve,dirname,basename} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const lab=import.meta.dirname, work=resolve(process.env.CANVAS_RUNS||'sandbox/canvas-test');
const [id,stage='initial']=process.argv.slice(2), key=id+'-'+stage;
const testdir=join(work,'check-'+key), base=join(work,'base');
const patch=fs.readFileSync(join(lab,'patches',key+'.patch'));
const capture=JSON.parse(fs.readFileSync(join(lab,'patches',key+'.json')));
assert.equal(capture.sha256,createHash('sha256').update(patch).digest('hex'));
const out=join(lab,'runs');fs.mkdirSync(out,{recursive:true});
const env={...process.env,npm_config_offline:'true',GOMAXPROCS:'2',RAYON_NUM_THREADS:'2',NO_COLOR:'1',VITEST_MAX_WORKERS:'1'};
if(!fs.existsSync(testdir)){
 execFileSync('bash',[join(lab,'seed.sh'),basename(testdir)],{env});
 if(patch.length)execFileSync('git',['apply','--index','--whitespace=nowarn','-'],{cwd:testdir,input:patch});
}
assert.deepEqual(execFileSync('git',['diff','--cached','--full-index','--binary','HEAD'],{cwd:testdir,maxBuffer:32000000}),patch);
const steps={};
function run(name,command,args){
 const p=spawnSync(command,args,{cwd:testdir,env,timeout:200000,encoding:'utf8',maxBuffer:8e6});
 const output=(p.stdout+'\n'+p.stderr).replaceAll(testdir,'<checkout>').replaceAll(process.cwd(),'<root>').replace(/\x1b\[[0-9;]*m/g,'');
 fs.writeFileSync(join(testdir,'sandbox/'+name+'.log'),output);
 const lines=output.split('\n').map(s=>s.trim()).filter(Boolean);
 const error=lines.filter(s=>/error|failed|cannot|expected|could not|^×|^✖|^FAIL|no test files/i.test(s)&&!s.includes('npm error')).map(s=>s.slice(0,320));
 const tests=lines.find(s=>/^Tests\s/.test(s));
 const ok=p.status===0&&(!name.startsWith('original')||/\d+ passed/.test(tests));
 steps[name]={ok,tests,signal:p.signal,...(!ok?{diagnostic:(error.length?error:lines.slice(-5)).slice(0,12)}:{})};
}
const npm=(name,...args)=>run(name,'npm',args);
const build=(name,ws,...args)=>npm(name,'run','build','-w',ws,...args);
const vscode='calm-plugins/vscode',hub='calm-hub-ui',c4='calm-hub-extensions/c4',ea='calm-hub-extensions/ea-layers';
const paths=capture.files.map(f=>f.path);
if(paths.some(p=>p.startsWith('calm-models/')))build('models','calm-models');
fs.rmSync(join(testdir,'calm-diagram/dist'),{recursive:true,force:true});
build('diagram','calm-diagram');build('c4',c4);build('layers',ea);build('canvas',vscode);build('hub',hub,'--','--sourcemap');
npm('types','run','typecheck','-w',vscode);
const testFiles=[[hub,'src/extensions/lens/DiagramLensView.test.tsx','originalHub'],[c4,'src/server.spec.ts','originalC4'],[ea,'src/server.spec.ts','originalLayers']];
for(const [ws,rel,check] of testFiles){
 const path=join(testdir,ws,rel), name='Original'+basename(rel), test=join(dirname(path),name);
 const orig=fs.readFileSync(join(base,ws,rel),'utf8');
 const core='calm-hub/src/main/resources/META-INF/calm-extensions/notations/core.json';
 const fixture=join(dirname(test),'OriginalCore.json');
 if(ws===hub)fs.copyFileSync(join(base,core),fixture);
 fs.writeFileSync(test,orig.replace('../../../../'+core,'./OriginalCore.json'));
 try{npm(check,'test','-w',ws,'--',name,'--maxWorkers=1','--testTimeout=20000')}
 finally{fs.unlinkSync(test);if(ws===hub)fs.unlinkSync(fixture)}
}
const geometry=paths.find(p=>p.startsWith('calm-diagram/src/')&&/geometry\.[tj]sx?$/.test(p)&&fs.existsSync(join(testdir,p)))||'calm-diagram/src/lens/geometry.ts';
const release=JSON.parse(execFileSync('node',[join(lab,'release.mjs'),testdir,geometry],{encoding:'utf8'}));
const maps={};
for(const [where,dir] of Object.entries({hub:hub+'/build/assets',host:vscode+'/dist',web:vscode+'/dist/webview'})){
 const folder=join(testdir,dir);maps[where]=[];
 for(const file of fs.existsSync(folder)?fs.readdirSync(folder).filter(f=>f.endsWith('.js.map')):[]){
  const map=JSON.parse(fs.readFileSync(join(folder,file)));
  for(const [i,s] of map.sources.entries()){
   if(s.includes('node_modules')) continue;
   const code=map.sourcesContent?.[i]||'';
   const funcs=[...new Set([...code.matchAll(/function (fitShape|wrap|clamp|fitLine|LensCanvas|ShapeParts|layoutLens|c4LensReply|layersLensReply|projectC4)\b/g)].map(m=>m[1]))];
   if(/lens|calm-hub-extensions|calm-diagram/i.test(s)||funcs.length)maps[where].push({path:resolve(folder,s).replace(testdir+'/',''),funcs});
  }
 }
}
const result={key,sha256:capture.sha256,steps,release,maps};
fs.writeFileSync(join(out,key+'.json'),JSON.stringify(result,null,2)+'\n');
console.log(key,'failures:',Object.keys(steps).filter(k=>!steps[k].ok).join(',')||'none','release',release.hub,release.vscode,'shape',...Object.values(maps).map(ms=>ms.filter(m=>m.funcs.includes('fitShape')).map(m=>m.path).join(',')||'-'));
