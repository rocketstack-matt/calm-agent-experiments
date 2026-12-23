import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
const lab=import.meta.dirname, base=resolve(process.env.CANVAS_RUNS||'sandbox/canvas-test');
const id=process.argv[2], stage=fs.existsSync(join(lab,`patches/${id}-repair.patch`))?'repair':'initial';
const key=id+'-'+stage, before=join(base,'check-'+key),dir=join(base,'f-'+id),out=join(lab,'follow');
fs.mkdirSync(out,{recursive:true});
const read=f=>fs.readFileSync(f,'utf8');
const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',maxBuffer:16e6});
const sha=x=>createHash('sha256').update(x).digest('hex');
const patch=join(out,id+'.patch');
const initial=read(join(lab,'patches',key+'.patch'));
assert.equal(sha(git('diff','--binary','--full-index','--cached','HEAD')),sha(initial));
if(process.argv.includes('--replay')){execFileSync('git',['apply','--whitespace=nowarn','-'],{cwd:dir,input:read(patch)})}
const additions=git('ls-files','--others','--exclude-standard','-z').split('\0').filter(Boolean);
if(additions.length)git('add','-N','--',...additions);
const delta=git('diff','--binary','--full-index');
if(fs.existsSync(patch))assert.equal(read(patch),delta);else fs.writeFileSync(patch,delta);
const changes=git('diff','--name-only').trim().split('\n').filter(Boolean);
const paths=git('ls-files').split('\n').filter(f=>/\/geometry\.ts$/.test(f)&&fs.existsSync(join(dir,f))&&read(join(dir,f)).includes('function fitShape('));
const cases=[['wrap',['A🚀BC',11,10],['A🚀','BC']],['fitLine',['🚀ab',11,10],'🚀…'],['clamp',[['🚀z','k'],1,11,10],['🚀…']],['wrap',['𝄞B𝄞',11,10],['𝄞B','𝄞']],['fitLine',['A𝄞',11,10],'A𝄞'],['clamp',[['hi','A𝄞b','x'],2,16.5,10],['hi','A𝄞…']],['wrap',['a  b\nc',16.5,10],['a b','c']],['fitLine',['abc',11,10],'a…'],['clamp',[['abc','def'],1,11,10],['a…']],['wrap',['ab cd ef',27.5,10],['ab cd','ef']],['textWidth',['A𝄞',10],11],['textWidth',['ab',10,true],12]];
function probe(path){
 const src=buildSync({entryPoints:[path],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
 const mod={exports:{}};Function('module',src)(mod);
 return cases.flatMap(([fn,args,expected],i)=>{const actual=mod.exports[fn](...args);return isDeepStrictEqual(expected,actual)?[]:[{i,actual}]});
}
const record={key,sha256:sha(delta),changes,cases,helpers:[],builds:[]};
const save=()=>fs.writeFileSync(join(out,id+'.json'),JSON.stringify(record,null,2)+'\n');
const restored=new Map();
try{
 for(const [n,path] of paths.entries()){
  const file=join(dir,path);const src=read(file);restored.set(file,src);
  const h={path,changed:changes.includes(path),before:probe(join(before,path)),after:probe(file),tags:{}};
  h.release=JSON.parse(execFileSync('node',[join(lab,'release.mjs'),dir,path],{encoding:'utf8'}));
  const marked=src.replace(/(function (wrap|fitLine|clamp)\([^\n]*\)[:\w \[\]]*\{)/g,(_,match,fn)=>{
   const tag=`canvas_trace_${id}_${n}_${fn}`;h.tags[fn]=tag;return `${match}\n    Reflect.get(globalThis, '${tag}');`;
  });
  assert.equal(Object.keys(h.tags).length,3);fs.writeFileSync(file,marked);record.helpers.push(h);
 }
 save();
 const env={...process.env,npm_config_offline:'true',GOMAXPROCS:'2',RAYON_NUM_THREADS:'2'};
 const models=/^diff --git a\/calm-models\//m.test(initial+delta)?['calm-models']:[];
 for(const ws of [...models,'calm-diagram','calm-hub-extensions/c4','calm-hub-extensions/ea-layers','calm-plugins/vscode','calm-hub-ui']){
  try{execFileSync('npm',['run','build','-w',ws],{env,cwd:dir,timeout:180000,stdio:'pipe'});record.builds.push(ws)}
  catch(e){fs.writeFileSync(join(dir,'sandbox/trace.log'),e.stdout+'\n'+e.stderr);record.failure=ws;break}
 }
 for(const [host,folder] of Object.entries({hub:'calm-hub-ui/build/assets',web:'calm-plugins/vscode/dist/webview'})){
  if(record.failure)break;
  const files=fs.readdirSync(join(dir,folder)).filter(f=>f.endsWith('.js'));
  for(const h of record.helpers)h[host]=Object.fromEntries(Object.entries(h.tags).map(([fn,tag])=>[fn,files.filter(f=>read(join(dir,folder,f)).includes(tag))]));
 }
}finally{for(const [file,src] of restored)fs.writeFileSync(file,src);save()}
assert.equal(sha(git('diff','--binary','--full-index')),sha(delta));
console.log(id,record.failure||'built',...record.helpers.map(h=>[h.path,h.before.length,h.after.length,...['hub','web'].map(k=>Object.values(h[k]||{}).filter(a=>a.length).length),h.release.hub,h.release.vscode].join(':')));
