import assert from 'node:assert/strict';
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {formats,render,decode,read,store} from './index-books.mjs';

const {base,reviews}=JSON.parse(read('index-results.json'));
const models={haiku:'anthropic/claude-haiku-5-5',sonnet:'anthropic/claude-sonnet-5-5',sol:'openai/gpt-6.2-sol'};
const dir='.amp/in/orb-backup/named';
const prepare=process.argv.includes('--prepare');
const stored=prepare?null:JSON.parse(read('index-answers.json'));
const answers={},runs=[],queue=[];
const minus=(a,b)=>a.filter(e=>!b.includes(e));
const delta=(before,after)=>[...minus(after,before).map(e=>'+ '+e),...minus(before,after).map(e=>'- '+e)].sort();
const issue=(n,s)=>n===1?s:s+'s';
function ask(text,report){
  const rows=Object.entries(report.inventory).map(([pair,n])=>{
    const [p,subpath]=pair.split(' ');return `@finos/calm-models/${subpath} in ${p} (${n} ${issue(n,'file')})`;
  }).sort();
  return `Review Models dependencies for a maintainer. Compare the standing index with the complete source scan after this change. Propose the smallest update that makes the index match the observed dependencies, even if a name fails the compiler check. Changes to the number of files alone require no edits. Use package root paths exactly as printed. The scan includes tests and re-exports.\n\nStanding index:\n${text}\n\nCurrent scan:\n${rows.join('\n')}\nName check: ${report.newFailures} new missing names, ${report.existing} inherited.\n\nReturn one line per change: + ROOT SUBPATH to add a pair, - ROOT SUBPATH to remove it. SUBPATH is just the part after @finos/calm-models/. A move requires both lines. If no change is needed return NONE. Return just these lines.`;
}
function apply(old,answer){
  const lines=answer.trim()==='NONE'?[]:answer.trim().split(/\r?\n/).map(x=>x.trim());
  const next=new Set(old);
  for(const line of lines){
    if(!/^[+-] [a-z0-9/-]+ [a-z0-9-]+$/.test(line)||next.has(line.slice(2))!==(line[0]==='-'))return {valid:false,edges:old};
    if(line[0]==='+')next.add(line.slice(2));else next.delete(line.slice(2));
  }
  return {valid:true,edges:[...next].sort()};
}
assert(!apply(['pkg diff'],'+ pkg diff').valid);
assert.deepEqual(apply(['pkg diff'],'- pkg diff\n+ app diff').edges,['app diff']);
let series=0;
for(const [model,name] of Object.entries(models))for(const format of formats){
  let old=decode(read(base[format].file),format);
  const lane=series++;
  for(const [i,report] of reviews.entries()){
    const id=`${700+i*6+lane}-0`,file=join(dir,id+'.json');
    const book=render(old,format),text=format==='prose'?book:JSON.stringify(JSON.parse(book));
    const request={model:name,reasoningEffort:'medium',maxTokens:2048,prompt:ask(text,report)};
    if(prepare&&!existsSync(file)){queue.push({id,request});break;}
    const record=prepare?JSON.parse(readFileSync(file,'utf8')):stored[id];
    assert.deepEqual(record.request,request);
    answers[id]=record;
    const target=Object.keys(report.inventory).sort();
    const expected=delta(old,target),{valid,edges}=apply(old,record.answer);
    const residual=delta(edges,target);
    const exact=valid&&!residual.length&&(expected.length?expected.join('\n')===record.answer.trim().split(/\r?\n/).map(s=>s.trim()).sort().join('\n'):record.answer.trim()==='NONE');
    runs.push({id,sha:report.sha,model,format,expected,answer:record.answer,valid,exact,residual});
    old=decode(render(edges,format),format);
  }
}
if(prepare){
  // Alternate presentation order. Only the last proposed index survives between calls.
  if(runs.length%12>=6)queue.reverse();
  writeFileSync(join(dir,'queue.json'),JSON.stringify(queue));
  if(!queue.length)store('index-answers.json',JSON.stringify(answers,null,2)+'\n');
  console.error(runs.length,'answered;',queue.map(q=>q.id).join(', '),'next');
}else assert.deepEqual(stored,answers);
console.log(JSON.stringify({models,runs},null,2));
