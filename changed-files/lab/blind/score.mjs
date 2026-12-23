import {save,read} from './design.mjs';
import {requests,load,forms,ids,models,run,modes,graph} from './study.mjs';
import assert from 'node:assert/strict';
const cases=load('cases'),routes=run(),source=load('source'),changes=load('changes');
const inputs=load('review-inputs'),evidence=load('callers'),reports=load('review-scores');
assert.deepEqual(inputs.proof,evidence.slice(2));
assert.equal(reports.length,18);
const arms=['none','forward','callers','all','add','remove'];
const reviews=reports.map(([name,result,excerpt,note],i)=>{
  assert.equal(name,'p'+String(i+1).padStart(2,'0'));
  const arm=arms[Math.floor(i/3)],m=i%3;
  const sample=inputs.allocation[i]??inputs.allocation[i-9];
  assert.equal(sample.model,models[m]);
  const line=inputs.allocation[6].direction.split('\n').find(s=>s.startsWith('D18 '));
  const direction=arm==='add'?sample.direction+'\n'+line:arm==='remove'?sample.direction.replace('\n'+line,''):sample.direction;
  const d18=direction.includes('D18 ');
  assert.equal(d18,['add','callers','all'].includes(arm));
  return {name,arm,m,bad:sample.order[0]==='t01'?'X':'Y',result,d18,excerpt,note};
});
const tokens=load('tokens');
function grade(answers,repeat){
  const trials=[];
  for(const req of requests()){
    if(repeat&&req.m!==0)continue;
    const {id,form,keys,m}=req;
    const {answer,error}=answers[id+(repeat?'-high':'')];
    const lists=error?keys.map(()=>null):JSON.parse(answer.trim().replace(/^```json\s*|\s*```$/g,''));
    assert.equal(lists.length,keys.length);
    for(const [index,selected] of lists.entries()){
      if(selected){assert.equal(new Set(selected).size,selected.length);assert(selected.length<=4&&selected.every(k=>ids.includes(k)))}
      const k=keys[index];
      for(const item of form==='paths'&&k==='A'?['A','J']:[k]){
        const {key}=cases.find(c=>c.id===item);
        const missing=key.filter(i=>!selected?.includes(i));
        const other=selected?.filter(i=>!key.includes(i))??[];
        trials.push({item,form,m,selected,missing,other,ok:!!selected&&!missing.length&&(key.length>0||!selected.length)});
      }
    }
  }
  return trials;
}
const first=grade(load('answers'),false),retry=grade(load('repeat'),true);
const field=cases.filter(c=>c.key.length);
function stats(rows){
  const main=rows.filter(r=>r.item!=='M'),negative=rows.filter(r=>r.item==='M');
  assert.equal(main.length,field.length*negative.length);
  return {complete:main.filter(r=>r.ok).length,noAnswer:main.filter(r=>!r.selected).length,matched:main.reduce((v,r)=>v+(r.selected?.length??0)-r.other.length,0),extras:main.reduce((v,r)=>v+r.other.length,0),negative:negative.filter(r=>r.ok).length,overreach:negative.filter(r=>r.selected?.length).length,misses:main.filter(r=>!r.ok).map(r=>r.item+':'+r.m+':'+(r.selected?r.missing.join(','):'limit'))};
}
const totals=Object.keys(forms).map(form=>{
  const rows=first.filter(r=>r.form===form),again=retry.filter(r=>r.form===form);
  const byModel=models.map((_,i)=>stats(rows.filter(r=>r.m===i)));
  return {form,...stats(rows),byModel,repeat:stats(again),alternative:stats([...rows.filter(r=>r.m!==0),...again]),median:tokens[form].median};
});
const methods=[...modes,'source'];
const list=cases.map((c,i)=>{
  const selections=Object.fromEntries(methods.map(k=>{
    const {ids,roots,unknown,expanded,refs,additional}=k==='source'?source[i]:routes[i][k];
    return [k,{ids,roots,unknown,expanded,...(k==='source'?{refs,additional}:{}),missing:c.key.filter(id=>!ids.includes(id)),tokens:tokens[k].tokens[i]}];
  }));
  return {...c,selections,trials:first.filter(t=>t.item===c.id),repeat:retry.filter(t=>t.item===c.id)};
});
const byMethod=methods.map(mode=>{
  const sel=list.filter(c=>c.key.length).map(c=>c.selections[mode]);
  return {mode,complete:sel.filter(s=>!s.missing.length).length,misses:sel.flatMap(s=>s.missing),count:sel.reduce((v,s)=>v+s.ids.length,0),median:tokens[mode].median,total:tokens[mode].total};
});
const metric={totals,byMethod,targets:field.flatMap(c=>c.key).length,history:{changes:changes.length,expanded:changes.filter(c=>c.expanded).length,full:changes.filter(c=>c.count===ids.length).length},checks:source.slice(cases.length).map(({id,missing})=>[id,missing])};
const summary={...metric,list,reviews,rules:graph.rules};
if(process.argv.includes('--save'))save('results.json',summary);else assert.deepEqual(load('results'),summary);
console.table(totals.map(({form,complete,noAnswer,matched,extras,negative,overreach,median,byModel,repeat,alternative})=>({form,complete,noAnswer,matched,extras,negative,overreach,median,models:byModel.map(m=>m.complete).join(','),haikuRepeat:repeat.complete,sensitivity:alternative.complete})));
console.table(byMethod);console.log(metric.history,metric.targets,metric.checks);
for(const arm of arms)console.log(arm,reviews.filter(r=>r.arm===arm).map(r=>r.result));
assert.equal(load('validation').hasErrors,false);assert.match(read('suite.txt'),/Tests run: 487, Failures: 0, Errors: 0, Skipped: 0\n\[INFO\] BUILD SUCCESS/);
