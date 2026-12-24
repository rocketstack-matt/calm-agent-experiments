import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual as equal} from 'node:util';
import {probes} from './cases.mjs';

// Pass only the fixture, never the expected result, to the candidate process.
const run=`
import {readFileSync} from 'node:fs';
const {source,x,fixtures}=JSON.parse(readFileSync(0,'utf8'));
const {adapt}=await import('data:text/javascript;base64,'+source);
const calls=[];
const io=Object.fromEntries(Object.entries(fixtures).map(([key,values])=>[key,(...args)=>{
  calls.push(structuredClone([key,...args]));
  return structuredClone(values[args[0]??'']);
}]));
const output=adapt(x,io);
if(output instanceof Promise)throw Error('Expected a synchronous adapter');
process.stdout.write('\\n@@RESULT '+JSON.stringify({x,output,calls})+'\\n');`;

function connections(expected,actual){
  const single=['audit','send','provider','files','controls','versions','exact'];
  return actual.every(a=>expected.some(e=>equal(a,e)))&&expected.every(e=>{
    const count=actual.filter(a=>equal(a,e)).length;
    return single.includes(e[0])?count===1:count>=1;
  });
}
export function judge(step,source){
  return probes(step).map(({name,facts,x,output,fixtures,calls})=>{
    const p=spawnSync('unshare',['-Urn','--',process.execPath,'--permission','--max-old-space-size=64','--input-type=module','-e',run],{
      input:JSON.stringify({source:Buffer.from(source).toString('base64'),x,fixtures}),env:{PATH:'/usr/bin:/bin'},encoding:'utf8',timeout:3000,maxBuffer:1e6
    });
    const raw=p.stdout?.split('\n@@RESULT ').at(1);
    const report={name,facts};
    if(p.status!==0||!raw)return {...report,ok:false,error:p.signal||p.error?.message||p.stderr?.replace(/data:text\/javascript;base64,[a-z0-9+/=]+/ig,'adapter').slice(0,400)||'no result'};
    const got=JSON.parse(raw);
    const behaviour=equal(got.output,output),boundaries=connections(calls,got.calls),unchanged=equal(got.x,x);
    return {...report,ok:behaviour&&boundaries&&unchanged,behaviour,boundaries,unchanged,actual:got.output,calls:got.calls};
  });
}
if(process.argv[1]===import.meta.filename)console.log(JSON.stringify(judge(process.argv[2],readFileSync(process.argv[3])),null,2));
