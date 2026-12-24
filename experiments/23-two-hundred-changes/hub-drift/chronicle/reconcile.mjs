import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join} from 'node:path';
const root=import.meta.dirname;
const read=file=>fs.readFileSync(join(root,file),'utf8');
const split=file=>read(file).trimEnd().split('\n').map(row=>row.split('\t'));
const old=JSON.parse(read('../history-key/reviews.json'));
const original=Object.fromEntries(split('../history-key/rulings.tsv'));
const files=fs.readdirSync(root);
const corrections=files.includes('rulings.tsv')?Object.fromEntries(split('rulings.tsv')):{};
const facts=Object.groupBy(split('facts.tsv'),row=>row[0]);
const rationale=Object.fromEntries(['../history-key/rulings.tsv','rulings.tsv'].flatMap(file=>split(file).map(([step,,reason])=>[step,reason])));
const intentOnly=new Set(['021:standards-goal','037:extension-design','039:interaction-design','045:personal','046:reservation-rule','058:storage-decision','081:validation-design','083:extension-design','083:interaction-design','083:validation-design','083:whole-target','195:whole-target']);
const observedOnly=new Set(['021:standards','042:search-scope','046:reservation-check','108:resolution']);
const unscored={
  '009':'When public URLs become available or which long-term distribution route wins.',
  '014':'Approver membership in schema governance.',
  '017':'The historical contents of dependency dashboard #199.',
  '023':'Approver membership in schema governance.',
  '042':'Reviewer permission. Only the merged change is available.',
  '093':'Implementation of search and inspector before their own merges.',
  '102':'Promises about reopening older database files.',
  '142':'Whether the opt-out meets a consent standard.',
  '162':'Whether the opt-out meets a consent standard.',
  '168':'What internal extension changes qualify as readOnly.',
  '173':'Permission to migrate reserved decorators or support flow rendering in Hub.',
  '200':'Authority for arbitrary Undo sources or guarantees of atomic overwrite and verified Undo provenance.'
};
const active=new Map();
const rows=[];
for(let i=1;i<=8;i++){
  const pair=['a','b'].map(x=>`${x}0${i}.tsv`);
  if(!pair.every(f=>files.includes(f))){assert(process.argv.includes('--preview'),'missing '+pair);continue}
  const [left,right]=pair.map(name=>{
    const batch=split(name); assert.equal(batch.length,25,name);
    for(const [j,fields] of batch.entries()){
      const src=old[(i-1)*25+j];
      assert.equal(fields.length,8,name+' '+src.step);
      assert.equal(fields[0],src.step);assert.equal(fields[1],src.sha.slice(0,9));
      assert(/^[UKH]$/.test(fields[2]));assert(fields[6].length>2,src.step);
    }
    return batch;
  });
  for(const [j,a] of left.entries()){
    const b=right[j],src=old[(i-1)*25+j],{step,sha}=src;
    const before=original[step]||src.calls[0],after=corrections[step]||before;
    const prev=src.calls.slice(1),now=a[2]+b[2];
    if(process.argv.includes('--concerns')&&(now!==before+before||a[7]!=='-'||b[7]!=='-'))console.log(step,before,prev,now,a[7].slice(0,125),b[7].slice(0,125));
    if(!process.argv.includes('--preview'))assert.equal(Boolean(facts[step]),after==='U',step);
    const changes=(facts[step]||[]).map(([,topic,text])=>{
      const id=step+':'+topic,previous=active.get(topic)||null;
      assert.notEqual(previous,id); active.set(topic,id);
      return {id,topic,previous,intent:observedOnly.has(id)?null:text,observed:intentOnly.has(id)?null:text};
    });
    if(now!==after+after)assert(rationale[step],step);
    rows.push({step,sha,before,after,prev,now,a:a.slice(3),b:b.slice(3),rationale:rationale[step]||null,unscored:unscored[step]||null,changes});
  }
}
const count=fn=>rows.filter(fn).length;
const changed=rows.filter(r=>r.before!==r.after).map(r=>r.step);
console.log({n:rows.length,priorAgreement:count(r=>r.prev[0]===r.prev[1]),agreement:count(r=>r.now[0]===r.now[1]),bothUpdate:count(r=>r.now==='UU'),bothKeep:count(r=>r.now==='KK'),first:count(r=>r.now[0]==='U'),second:count(r=>r.now[1]==='U'),before:count(r=>r.before==='U'),updates:count(r=>r.after==='U'),keeps:count(r=>r.after==='K'),changed});
if(!process.argv.includes('--preview')){
  assert.equal(rows.length,200);assert.equal(count(r=>r.before==='U'),99);
  for(const id of [...intentOnly,...observedOnly])assert(rows.some(r=>r.changes.some(c=>c.id===id)),id);
  const text=JSON.stringify(rows,null,2)+'\n';
  if(process.argv.includes('--write'))fs.writeFileSync(join(root,'key.json'),text,{flag:'wx'});
  else assert.equal(read('key.json'),text);
}
