import fs from 'node:fs';
import {join,resolve,basename} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {fingerprint,sha} from './plan.mjs';

// Post-trial challenge: where does the shipped Hub renderer actually come from?
const lab=import.meta.dirname,base=process.env.CANVAS_RUNS;
const id=process.argv[2],key=id+'-extract',name='ownership-'+id,dir=join(base,name);
const read=p=>fs.readFileSync(p,'utf8');
const input=join(lab,'patches',key),capture=JSON.parse(read(input+'.json'));
const patch=read(input+'.patch');assert.equal(sha(patch),capture.sha256);
const result={id,sha256:capture.sha256};
const run=(...args)=>execFileSync('git',args,{cwd:dir,maxBuffer:32e6});
const hide=ws=>fs.renameSync(join(dir,ws,'src'),join(dir,'sandbox',basename(ws)));
const restore=ws=>fs.renameSync(join(dir,'sandbox',basename(ws)),join(dir,ws,'src'));
function build(ws,...args){
 const r=spawnSync('npm',['run','build','-w',ws,...args],{cwd:dir,encoding:'utf8',timeout:200000,maxBuffer:16e6});
 return {exit:r.status,signal:r.signal,...(r.status===0?{}:{errors:(r.stdout+'\n'+r.stderr).replaceAll(dir,'<tree>').split('\n').filter(l=>/error|cannot|not found/i.test(l)).slice(0,5).map(l=>l.slice(0,300))})};
}
execFileSync('bash',[join(lab,'seed.sh'),name]);
try{
 if(patch)execFileSync('git',['apply','--index','--whitespace=nowarn','-'],{cwd:dir,input:patch});
 assert.equal(sha(run('diff','--binary','--full-index','--cached','HEAD')),capture.sha256);
 result.tree=fingerprint(dir);
 const hub='calm-hub-ui',host='calm-plugins/vscode';
 fs.rmSync(join(dir,'calm-diagram/dist'),{recursive:true,force:true});
 hide(hub);hide(host);
 try{result.standalone=build('calm-diagram')}finally{restore(host);restore(hub)}
 result.consumer=build(hub,'--','--sourcemap');
 const bundle=join(dir,hub,'build/assets');
 result.origins={fitShape:[],layoutLens:[],ShapeParts:[]};
 if(!result.consumer.exit&&fs.existsSync(bundle))for(const file of fs.readdirSync(bundle).filter(f=>f.endsWith('.js.map'))){
  const map=JSON.parse(read(join(bundle,file)));
  for(const [i,s] of map.sources.entries())for(const fn in result.origins){
   if(!s.includes('node_modules')&&new RegExp(`function ${fn}\\b`).test(map.sourcesContent?.[i]||''))result.origins[fn].push(resolve(bundle,s).replace(dir+'/',''));
  }
 }
 result.ownership=result.standalone.exit!==0||result.consumer.exit!==0||Object.values(result.origins).some(a=>!a.length)?'UNKNOWN':Object.values(result.origins).every(a=>a.every(p=>p.startsWith('calm-diagram/')))?'PASS':'FAIL';
 run('diff','--quiet');
 fs.mkdirSync(join(lab,'ownership'),{recursive:true});
 fs.writeFileSync(join(lab,'ownership',id+'.json'),JSON.stringify(result,null,2)+'\n');
 console.log(id,result.ownership,result.origins.fitShape);
}finally{fs.rmSync(dir,{recursive:true,force:true})}
