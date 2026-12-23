// Replay one proposed required check, outside the agent and its patch.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {cases} from './prepare.mjs';
import {probe} from './probes.mjs';

const [task,run]=process.argv.slice(2);
const readReport=file=>JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL(file,import.meta.url))]));
try{
  const june=task==='june';
  const allowed=june?['base','merged']:['merged',...Object.keys(cases[task].runs)];
  if(!allowed.includes(run))throw Error('Unknown snapshot');
  const {control,check,matched}=readReport('routing.mjs')[june?'consumer':cases[task].model];
  if(!control||!matched.length)throw Error('Unresolved scope');
  let rows;
  if(june){
    if(control!=='DIFF-01'||check!=='named-exports')throw Error('Unrecognised import check');
    rows=readReport('consumer.mjs')[run].imports.map(i=>({pass:i.exists,name:i.path+':'+i.line}));
  }else{
    rows=await probe(task,run);
  }
  if(!rows.length||rows.some(r=>typeof r.pass!=='boolean'))throw Error('Missing evidence');
  const failures=rows.filter(r=>!r.pass).map(r=>r.name);
  console.log(JSON.stringify({task,run,control,check,total:rows.length,failures,verdict:failures.length?'Reject':'Pass'}));
  process.exitCode=failures.length?1:0;
}catch(e){
  console.log(JSON.stringify({task,run,verdict:'Incomplete',reason:e.message}));
  process.exitCode=2;
}
