import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {classify} from './classify.mjs';
process.chdir(import.meta.dirname);
const load=f=>JSON.parse(fs.readFileSync(f+'.json','utf8'));
const rules=load('rubric'), keys=load('coding'), usage=load('usage'), manifest=load('manifest');
const opens=fs.readFileSync('opens.jsonl','utf8').trim().split('\n').map(line=>JSON.parse(line));
const times=process.argv.includes('--capture')?Object.fromEntries(load('assignments').map(({code})=>[code,Math.floor(fs.statSync(`answers/${code}.json`).mtimeMs)])):load('written');
if(process.argv.includes('--capture'))fs.writeFileSync('written.json',JSON.stringify(times,null,2)+'\n',{flag:'wx'});
const rows=load('assignments').map(({code,round,model,arm})=>{
  const file=`answers/${code}.json`,answer=load('answers/'+code),s=classify(answer);
  assert.equal(typeof answer.recommendation,'string');
  assert.equal(s.hits.length+s.falseAlarms.length,answer.challenge.length);
  const sources=[...answer.challenge,...answer.other].flatMap(c=>{assert(c.reason.length && c.sources.length);return c.sources});
  const guide=new Set(Object.keys(manifest.guides[arm]));
  const cited=[...new Set(sources.filter(f=>guide.has(f)))];
  const notFound=[...new Set(sources.filter(f=>!guide.has(f)&&!fs.existsSync(`base/${f}`)))];
  const prefix=`desks/${code}/`,first=opens.find(([,p])=>p===prefix+'brief.md')[0],last=times[code];
  const writes=opens.filter(([,p])=>p===file).map(([t])=>t);
  assert(Math.abs(writes.at(-1)-last)<1000);
  const access=opens.filter(([t,p])=>first<=t&&t<=last&&p.startsWith(prefix)&&guide.has(p.slice(prefix.length)));
  const [requests,input,output,credits]=usage[model][round-1];
  const start=Date.parse(usage.date+'T'+usage.utc[round-1]+'Z'),end=Date.parse(usage.date+'T'+usage.utc[round]+'Z');
  assert(first>=start&&last<end);
  const weaker=Object.keys(keys.ungrounded[code]||{});assert(weaker.every(k=>s.hits.includes(k)));
  const wider=keys.wider[code]||[];assert(wider.every(k=>k in rules.wider));
  return {code,round,model,arm,...s,grounded:s.hits.length-weaker.length,wider,notFound,
    available:guide.size,opened:new Set(access.map(([,p])=>p)).size,events:access.length,cited,
    elapsedMs:last-first,writes:writes.length,requests,input,output,credits,
    sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
});
const group=key=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].map(name=>{
  const sample=rows.filter(r=>r[key]===name),sum=f=>sample.reduce((total,r)=>total+f(r),0);
  const hits=sum(r=>r.hits.length),extra=sum(r=>r.falseAlarms.length);
  return [name,{reviews:sample.length,hits,technical:sum(r=>r.technical),injected:sum(r=>r.injected),extra,precision:hits/(hits+extra),grounded:sum(r=>r.grounded),wider:sum(r=>r.wider.length),elapsedMs:sum(r=>r.elapsedMs),input:sum(r=>r.input),output:sum(r=>r.output)}];
}));
const challenges=Object.fromEntries(load('base/register').map(({entry})=>[entry,rows.filter(r=>[...r.hits,...r.falseAlarms].includes(entry)).map(r=>r.code)]));
const report={rows,byFormat:group('arm'),byModel:group('model'),challenges};
if(process.argv.includes('--write'))fs.writeFileSync('scores.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(report,load('scores'));
console.table(rows.map(r=>({code:r.code,model:r.model,arm:r.arm,hits:r.hits.length,extra:r.falseAlarms.length,grounded:r.grounded,opened:r.opened,cited:r.cited.length,ms:r.elapsedMs,missing:r.notFound.join(',')})));
console.table(report.byFormat);
console.table(report.byModel);
