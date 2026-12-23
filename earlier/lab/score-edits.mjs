// Inspect the saved answers before running this in a disposable checkout. Never execute new model output automatically.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {cpSync,rmSync,writeFileSync,existsSync} from 'node:fs';
import ts from 'typescript';
import {unpack} from './prepare.mjs';
import {trials,inputs,read,client,home,lab,isJava,baseline} from './later.mjs';
import {weights,seeds,context,question,settings} from './edits.mjs';
import {checkClient,checkJava} from './later-checks.mjs';
import {candidates,feedback,scenario} from './choices.mjs';
import {fileURLToPath} from 'node:url';
async function replay(){
const data=JSON.parse(read(join(lab,'answers.json'))), choices=JSON.parse(read(join(lab,'choices.json')));
const catalog=candidates();
assert.deepEqual(choices.catalog,catalog);
const sizes=['0.6','1.7','4'],arms=Object.keys(inputs);
assert.equal(choices.runs.length,72);
for(const size of sizes)for(const arm of arms)for(let i=0;i<8;i++){
  const rows=choices.runs.filter(r=>r.arm===arm&&r.size===size&&r.i===i);
  assert.equal(rows.length,1);
  const [r]=rows,{order,seed}=scenario(arm,i);
  assert.deepEqual(r.order,order);assert.equal(r.seed,seed);
  assert.equal(r.note,feedback(r.first.patch,catalog));assert.equal(!!r.note,!!r.retry);
  for(const x of [r.first,r.retry].filter(Boolean))assert.equal(x.patch,order['ABCD'.indexOf(x.letter)]);
}
await checkEdits(sizes,arms,data);
}
const opts={strict:true,noEmit:true,types:[],target:ts.ScriptTarget.ES2022,skipLibCheck:true,lib:['lib.es2022.d.ts']};
const host=ts.createCompilerHost(opts),defaultSource=host.getSourceFile.bind(host),cache=new Map();
let src;
host.getSourceFile=(path,...args)=>{
  if(path==='snippet.ts')return ts.createSourceFile(path,src,opts.target,true);
  if(!cache.has(path))cache.set(path,defaultSource(path,...args));
  return cache.get(path);
};
function diagnostic(snippet){
  src=snippet.startsWith('export')?snippet:`
interface HubExtension {id:string;hubApi:number;version?:string}
interface HubPersonalNamespace {name:string;exists:boolean;owned:boolean}
interface HubPersonalNamespaceCreateResult {name:string;created:boolean;location:string}
interface Response {data:any;status:number;headers:Record<string,string>}
class Client {
  declare ax:{get(path:string):Promise<Response>;put(path:string):Promise<Response>};
  declare extractValues:<T>(data:unknown,endpoint:string)=>T[];
  declare wrapError:(e:unknown,endpoint:string)=>Error;
  ${snippet}
}`;
  const program=ts.createProgram(['snippet.ts'],opts,host);
  const file=program.getSourceFile('snippet.ts');
  const err=program.getSyntacticDiagnostics(file)[0]??program.getSemanticDiagnostics(file)[0];
  return err&&`TS${err.code}: `+ts.flattenDiagnosticMessageText(err.messageText,' ');
}
export async function score(t,raw,dir,original){
  const value=raw.trim();
  if(!value||value.includes('\n'))return {status:'format',error:'Not a single line'};
  const c=context(t),snippet=c.source.replace('___',()=>value);
  let result;
  if(isJava(t)){
    writeFileSync(join(dir,'Resolver.java'),snippet);
    result=checkJava(dir);
    if(result.error)return {status:'build',error:result.error};
  }else{
    const err=diagnostic(snippet);
    if(err)return {status:'build',error:err};
    const start=original.indexOf(snippet.split('\n')[0]),end=original.indexOf(snippet.startsWith('export')?'\n}':'\n    }',start)+(snippet.startsWith('export')?2:6);
    assert(start>=0&&end>start);
    writeFileSync(join(dir,client),original.slice(0,start)+snippet+original.slice(end));
    result=await checkClient(dir,t);
  }
  return {status:result.rows.every(r=>r.pass)?'pass':'behaviour',rows:result.rows};
}
async function checkEdits(sizes,arms,data){
const checks=[],prompts={},dir=join(home,'one-edit');
assert.equal(data.length,225);
for(const t of trials){
  assert(!existsSync(dir));
  if(isJava(t))cpSync(baseline(t),dir,{recursive:true});
  else unpack(t.sha,dir,['shared/src']);
  try{
    const original=execFileSync('git',['show',t.sha+':'+client],{encoding:'utf8'});
    const unique=new Map();
    const correct=['response.status === 201','this.extractValues<HubExtension>(response.data, endpoint)','this.extractValues<string>(response.data, `GET ${endpoint}`)','ResourceVersion.latestRelease(versions)','string'];
    const wrong=['true','[]','[]','versions.getLast()','number'];
    const index=trials.indexOf(t);
    assert.equal((await score(t,correct[index],dir,original)).status,'pass');
    assert.equal((await score(t,wrong[index],dir,original)).status,'behaviour');
    assert.equal((await score(t,'undefinedSymbol',dir,original)).status,'build');
    prompts[t.name]=Object.fromEntries(arms.map(arm=>[arm,question(t,arm)]));
    for(const size of sizes)for(const arm of arms)for(const seed of seeds){
      const rows=data.filter(r=>r.size===size&&r.arm===arm&&r.seed===seed&&r.task===t.name);
      assert.equal(rows.length,1);
      const {raw}=rows[0];
      // Secondary sensitivity check only: accept a complete return statement or the enclosing field label.
      const trimmed=raw.trim().replace(/^return\s+(.+?);?$/,'$1').replace(t.name==='Control IDs'?/^id\??:\s*/:t.name==='Namespace'?/^created:\s*/:/^$/,'');
      for(const edit of [raw,trimmed])if(!unique.has(edit))unique.set(edit,await score(t,edit,dir,original));
      checks.push({...rows[0],...unique.get(raw),tolerant:unique.get(trimmed).status});
    }
    console.error(t.name,unique.size,'unique edits',checks.filter(r=>r.task===t.name&&r.status==='pass').length,'pass');
  }finally{rmSync(dir,{recursive:true});}
}
console.log(JSON.stringify({weights,seeds,settings,prompts,checks},null,2));
}
if(process.argv[1]===fileURLToPath(import.meta.url))await replay();
