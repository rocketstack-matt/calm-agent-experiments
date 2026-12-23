import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const id=process.argv[2],lab=import.meta.dirname,dir=join(resolve(process.env.CANVAS_RUNS||'sandbox/canvas-test'),'f-'+id);
const read=f=>fs.readFileSync(f,'utf8');
const delta=JSON.parse(read(join(lab,'follow',id+'.json')));
const status=()=>execFileSync('git',['diff','--binary','--full-index'],{cwd:dir});
const clean=()=>assert.equal(createHash('sha256').update(status()).digest('hex'),delta.sha256);
clean();assert(!delta.failure);
const env={...process.env,npm_config_offline:'true',GOMAXPROCS:'2',RAYON_NUM_THREADS:'2'};
function build(ws){
 const p=spawnSync('npm',['run','build','-w',ws],{cwd:dir,timeout:150000,encoding:'utf8',env});
 const output=(p.stdout+'\n'+p.stderr).replaceAll(dir,'<checkout>').replaceAll(process.cwd(),'<root>').replace(/\x1b\[[0-9;]*m/g,'');
 return {ok:p.status===0,diagnostic:p.status!==0?output.split('\n').filter(s=>/could not resolve|cannot find|error:|failed to resolve|not found|could not load|no such file/i.test(s)).slice(0,5).map(s=>s.slice(0,200)):undefined};
}
const host='calm-plugins/vscode',hub='calm-hub-ui';
const hide=ws=>fs.renameSync(join(dir,ws,'src'),join(dir,'sandbox',ws.split('/').at(-1)+'-src'));
const show=ws=>fs.renameSync(join(dir,'sandbox',ws.split('/').at(-1)+'-src'),join(dir,ws,'src'));
const record={id};
hide(hub);
try{
 hide(host);
 try{record.diagram=build('calm-diagram')}finally{show(host)}
 if(record.diagram.ok)record.canvas=build(host);
}finally{show(hub)}
if(!record.diagram.ok)record.diagramRestored=build('calm-diagram');
if(!record.canvas?.ok)record.canvasRestored=build(host);
clean();
fs.mkdirSync(join(lab,'isolation'),{recursive:true});
fs.writeFileSync(join(lab,'isolation',id+'.json'),JSON.stringify(record,null,2)+'\n');
console.log(id,record.diagram.ok,record.canvas?.ok,record.canvasRestored?.ok,record.canvas?.diagnostic?.[0]||'');
