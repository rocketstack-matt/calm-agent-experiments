import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,writeFileSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {read,pins} from './design.mjs';
import {fields,signatures,oracle} from './tasks.mjs';

const allowed=new Set(('actor version versions caller enabled owner requested page hidden include rows true false null ResourceVersion latestRelease CurrentVersions of ArchivedItems visibleVersions request proxy legacy call apply reversed getFirst getLast isEmpty get size contains equals List this '+Object.keys(signatures).join(' ')).split(' '));
// The initial sandbox omitted Java stream operations. Keep its actual feedback reproducible.
if(process.argv.includes('--audit'))for(const op of ['stream','findFirst','orElse','map'])allowed.add(op);
export const safe=expr=>typeof expr==='string'&&expr.length>0&&expr.length<600&&expr.replace(/\b[A-Za-z]+\b/g,t=>allowed.has(t)?'':'#').replace(/==|!=|->|&&|\|\||\b0\b|[. ,\t\n\r()!?:]/g,'')==='';
const base='.amp/in/orb-backup/hub-jdk/';
const ref='calm-hub/src/main/java/org/finos/calm/';
export const files=m=>['domain/ResourceVersion','extensions/ExtensionProxyRequest','store/PageRequest',...m<3?[]:['domain/metadata/CurrentVersions','domain/Archivable','resources/ArchivedItems']];
const sources=new Map();
function source(m){
  if(!sources.has(m))sources.set(m,Object.fromEntries(files(m).map(f=>[f.split('/').at(-1)+'.java',execFileSync('git',['show',pins[m-1]+':'+ref+f+'.java'],{encoding:'utf8'})])));
  return sources.get(m);
}
export function tests(m){
  const cases={};
  const add=(id,scope,label,options={})=>cases[id]={scope:scope.split(' '),label,...options};
  add('smoke','select forward tool','A single visible release must be readable and produce an interactive preview.',{basic:true});
  add('dispatch','forward tool','Use forward and the proxy with caller, even when releases precede drafts.');
  add('off','tool','An inactive MCP switch must produce no call.');
  add('empty','forward tool','A missing version must produce no proxy request.');
  add('opaque','select tool forward','Preserve opaque store order and the last draft if there is no release.',{hidden:true});
  if(m>=2){
    add('list','supply picker','Return the single available row.',{basic:true});
    add('provide','supply',m===6?'Provider must return all eligible rows without paging.':'Provider must return a single page in store order.');
    add('present','picker',m===6?'Presenter must reverse then page supplied eligible rows.':'Presenter must preserve the supplied page unchanged.');
    add('offset','supply picker','The combined chooser must apply an offset exactly once.');
    add('joined','supply picker','Integrate both halves for offsets without limits and beyond the end.',{hidden:true});
  }
  if(m>=3){
    add('read','select','By-id reads ignore hidden versions unless all are hidden.');
    add('visible','supply picker','Filter hidden rows before taking a page.');
    add('archives','supply picker select','Handle explicit include and completely hidden histories.',{hidden:true});
  }
  if(m>=4){
    add('cron','nightly','An owned subscription must produce the preview of a release.',{basic:true});
    add('owner','nightly forward','Run as the subscription owner through forward, independently of MCP. Reject missing owners.');
    add('pin','nightly forward','Use a recorded pin even when it is archived.');
    add('deferred','nightly forward','Check drafts, a hidden default, and a missing owner with a pin.',{hidden:true});
  }
  if(m>=5){
    add('live','card outbound','A card must show a single public release.',{basic:true});
    add('share','card nightly tool outbound','All three implicit commands must use outbound and forward.');
    add('isolate','outbound tool nightly card','Do not implicitly dispatch an entirely archived history, even with include.');
    add('boundary','outbound card tool nightly','Exclude hidden releases even when a draft is the only visible version. Keep pins.',{hidden:true});
  }
  if(m===6){
    add('action','tile','The action must show a single revision.',{basic:true});
    add('click','supply picker tile','Use the first displayed version through forward as caller. Do not act on an empty page.');
    add('selected','supply picker tile','Ignore include, retain draft rows, and ignore MCP for clicks.',{hidden:true});
  }
  return cases;
}
function java(m,state){
  const methods=fields(m).map(k=>{
    assert(safe(state[k]),k);
    return `${signatures[k]} { ${k==='forward'?'forwarded++;':k==='outbound'?'resolved++;':''} return ${state[k]}; }`;
  });
  const fixture=read('Fixture.java.txt');
  return fixture.replaceAll(/\/\*M(\d)\*\/([\s\S]*?)\/\*end\*\//g,(_,min,block)=>m>=Number(min)?block:'').replace('/*methods*/',methods.join('\n')).replace('/*month*/',String(m));
}
const cache=process.argv.includes('--prepare');
export function evaluate(m,states){
  const cases=tests(m),src=source(m);
  const missing=state=>fields(m).filter(k=>!safe(state[k]));
  const codes=states.map(s=>missing(s).length?null:java(m,s));
  const results=new Map(),pending=[];
  mkdirSync(base,{recursive:true});
  const dir=mkdtempSync(base+'batch-');
  try{
    for(const code of new Set(codes.filter(Boolean))){
      const file=base+createHash('sha256').update(JSON.stringify(src)+code).digest('hex')+'.json';
      if(cache&&existsSync(file))results.set(code,JSON.parse(readFileSync(file)));
      else {
        const name='Patch'+pending.length;
        writeFileSync(dir+'/'+name+'.java',code.replaceAll('Fixture',name));
        pending.push({file,code,name});
      }
    }
    if(pending.length){
      for(const [file,text] of Object.entries(src))writeFileSync(dir+'/'+file,text);
      const run=(bin,args)=>execFileSync(bin,args,{cwd:dir,timeout:40000,encoding:'utf8'});
      run('javac',['--release','21','-proc:none','-d','.',...Object.keys(src)]);
      let batch=[...pending];
      while(batch.length){
        const compile=spawnSync('javac',['--release','21','-proc:none','-classpath','.','-Xmaxerrs','1000',...batch.map(x=>x.name+'.java')],{cwd:dir,timeout:40000,encoding:'utf8'});
        if(!compile.status&&compile.status!==0)throw Error('Compiler failed to run');
        if(!compile.status)break;
        const failed=new Set([...compile.stderr.matchAll(/^(Patch\d+)\.java:\d+: error:/gm)].map(x=>x[1]));
        assert(failed.size>0,compile.stderr);
        for(const x of batch)if(failed.has(x.name))results.set(x.code,['compile']);
        batch=batch.filter(x=>!failed.has(x.name));
      }
      for(const x of batch){
        const output=run('java',['-Xmx64m','-Xss256k','-cp','.',x.name]).trim().split(/\s+/);
        const names=output.map(v=>v.slice(1));
        assert.deepEqual(names,Object.keys(cases));
        results.set(x.code,output.filter(v=>v.startsWith('-')).map(v=>v.slice(1)));
      }
      if(cache)for(const x of pending)writeFileSync(x.file,JSON.stringify(results.get(x.code)));
    }
    return codes.map((code,i)=>{
      const bad=missing(states[i]);
      const failures=code?results.get(code):['format'];
      const compiled=code!==null&&!failures.includes('compile');
      const issues=compiled?failures.filter(k=>!cases[k].hidden).map(k=>cases[k]):[{scope:bad.length?bad:fields(m),label:bad.length?'Provide all required expressions using only the supported API.':'The supplied Java does not compile. Check signatures, parameters and available methods.'}];
      return {compiled,basic:compiled&&!failures.some(k=>cases[k].basic),failures,issues};
    });
  }finally{rmSync(dir,{recursive:true,force:true})}
}
if(process.argv.includes('--controls')){
  assert(!safe('System.exit(0)'));assert(!safe('null;'));assert(!safe('null /*ok*/'));
  for(let m=1;m<=6;m++){
    const s=oracle(m),mutants=[{forward:s.forward.replace('proxy','legacy')},{tool:'forward(caller,select())'},{forward:'proxy.call(actor, request(version))'}];
    if(m>=2)mutants.push({picker:'page.apply(rows)'},{supply:m===6?'page.apply(versions)':'versions'});
    if(m>=3)mutants.push({select:'ResourceVersion.latestRelease(versions)'});
    if(m>=4)mutants.push({nightly:'forward(caller,select())'},{nightly:'owner == null ? null : forward(owner,select())'});
    if(m>=5)mutants.push({outbound:'select()'},{card:'forward(caller,select())'});
    if(m===6)mutants.push({tile:'card()'});
    const [valid,invalid,broken,...wrong]=evaluate(m,[s,{...s,tool:'?'},{...s,tool:'foo()'},...mutants.map(x=>({...s,...x}))]);
    assert.deepEqual(valid.failures,[]);assert.deepEqual(invalid.failures,['compile']);assert.deepEqual(broken.failures,['format']);
    for(const result of wrong){assert(result.compiled);assert(result.issues.length>0)}
    console.log('M'+m,Object.keys(tests(m)).length,'checks;',wrong.length,'mutants rejected');
  }
}
