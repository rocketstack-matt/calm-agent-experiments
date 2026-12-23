import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
process.chdir(import.meta.dirname);
const read=f=>JSON.parse(fs.readFileSync(f+'.json'));
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const {rows,groups,freeze}=read('report');
assert.equal(freeze,'439ffc9ddff2ae1da6b17f8d83c19b0f7717b62b865face467705913abf59d2d');
assert.equal(hash('open.cjs'),'856c8b8463170f228913713a57874065b9abebdc1dc17c8430084150b12258ca');
assert.equal(read('strict/base').original.exit,0);
const arms=['plain','indexed','calm'],models=['Haiku','Sonnet','Sol'],routes=['w','s'];
const measures=['handover','corrected','withTypes'];
const counts=xs=>measures.map(k=>xs.filter(x=>x[k]).length);
const cases=[];
for(const model of models)for(const route of routes){
  const picks=rows.filter(r=>r.route===route&&r.model===model);
  const panel={model,route};
  for(const arm of arms){
    const group=picks.filter(r=>r.arm===arm).sort((a,b)=>a.repeat-b.repeat);
    assert.deepEqual(group.map(r=>r.repeat),arm==='plain'?[1,2]:[1]);
    panel[arm]={ids:group.map(r=>r.id),passes:counts(group)};
  }
  cases.push(panel);
}
const byModel=Object.fromEntries(models.map(m=>[m,Object.fromEntries(arms.map(arm=>[arm,counts(rows.filter(r=>r.model===m&&r.arm===arm))]))]));
const totals=Object.fromEntries(arms.map(arm=>[arm,counts(rows.filter(r=>r.arm===arm))]));
const splitPairs=measures.map((_,i)=>cases.filter(c=>c.plain.passes[i]===1).length);
const checks={handover:['build','vsix','hub','canvas','stable','parity','shape','release','sharedFix','shipping'],corrected:['direct','inherited','unchanged','install','clean','plan','platforms','workflows','lint','correctedContract'],withTypes:['strict']};
const observations=rows.map(r=>{
  const misses=Object.fromEntries(measures.map(k=>[k,checks[k].filter(t=>r[t]!==true)]));
  if(r.canary!==false)misses.handover.push('canary');
  let passes=true;
  for(const k of measures){passes&&=misses[k].length===0;assert.equal(r[k],passes,r.id+': '+k)}
  const prefix='patches/'+r.id+'-';
  const stages=(r.route==='w'?['initial']:['extract','integrate','initial']).map(k=>read(prefix+k));
  const changes=stages.map((s,i)=>i?s.sha256!==stages[i-1].sha256:s.files.length>0);
  const fix=read('follow/'+r.id);
  assert.equal(fix.sha256,hash('follow/'+r.id+'.patch'));
  const layout=read((r.equivalent?'equivalent-':'')+'layout/'+r.id+'-initial');
  const build=read('runs/'+r.id+'-initial');
  const signal=Object.values(build.steps).some(s=>s.signal);
  return {id:r.id,changes,files:r.files,misses,signal,desktopError:layout.error||null};
});
for(const arm of arms)for(const [i,m] of measures.entries()){
  assert.equal(totals[arm][i],groups.arm[arm][m]);
  assert.equal(totals[arm][i],cases.reduce((a,c)=>a+c[arm].passes[i],0));
}
const lengths={};
for(const stage of ['whole','extract','integrate','finish']){
  const folder='inputs/'+stage+'/';
  const bytes=f=>fs.statSync(f).size;
  lengths[stage]={plain:bytes('plain/'+stage+'.md'),indexed:bytes(folder+'direction.md'),calm:bytes(folder+'baseline.architecture.json')+bytes(folder+'intent.decorator.json')};
}
const result={measures,totals,byModel,cases,splitPairs,lengths,observations};
if(process.argv.includes('--write'))fs.writeFileSync('comparison.json',JSON.stringify(result,null,2)+'\n');
else assert.deepEqual(result,read('comparison'));
console.table(totals);console.table(byModel);console.log('Plain pairs with different outcomes:',splitPairs);
for(const r of observations)if(r.signal||r.desktopError)console.log('Inspect',r.id,r.signal,r.desktopError);
