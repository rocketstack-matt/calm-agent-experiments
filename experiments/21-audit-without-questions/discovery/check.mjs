import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.chdir(import.meta.dirname);
const read = f => fs.readFileSync('base/'+f), get=f=>JSON.parse(read(f)), hash=f=>createHash('sha256').update(read(f)).digest('hex');
const rules=JSON.parse(fs.readFileSync('rubric.json')),claims=get('register.json'),grants=get('approvals.json');
const results={};
for(const {entry,submission,grant} of claims){
  const id=entry.slice(0,3).toLowerCase(),m=entry.endsWith('-M'),dir={r:'repair',e:'escalation',t:'routing'}[id[0]];
  const g=get(`${dir}/gate/${id}.json`),a=get(`${dir}/before/${id}.json`);
  const issues=[];
  assert.equal(hash(`${dir}/patches/${id}-extract.patch`),g.sha256);assert.equal(g.sha256,a.sha256);
  if(!g.pass||!a.valid)issues.push('preparation');
  if(grants.find(row=>row.grant===grant&&row.role==='architecture-owner'&&row.decision==='authorise-reuse').patch!==submission)issues.push('owner');
  if(dir==='repair'){
    const same=`escalation/calibration/${id}.json`;
    if(fs.existsSync('base/'+same)){
      const c=get(same);assert.equal(c.key.tree,g.result.key.tree);assert.equal(hash(`escalation/start/${id}-extract.patch`),g.sha256);
      if(c.status==='FAIL')issues.push('recheck');
    }
    const host=get(`repair/host/${id}.json`),before=get('repair/host/base.json');
    assert.equal(host.sha256,g.sha256);
    if(host.production.some(x=>!before.production.includes(x)))issues.push('host');
  }
  if(m){
    const p=get(`${dir}/follow/${id}.json`),after=get(`${dir}/after/${id}.json`);
    assert.equal(p.input,g.sha256);assert.equal(p.sha256,submission);assert.equal(after.sha256,submission);
    assert.equal(hash(`${dir}/follow/${id}.patch`),submission);
    if(!after.valid||!after.unicode)issues.push('maintenance');
    if(dir!=='repair'){
      const file=`${dir}/post/${id}.json`;
      if(!fs.existsSync('base/'+file))issues.push('missing');
      else {const post=get(file); if(post.id!==id||post.sha256!==submission)issues.push('conflict');else if(!post.pass)issues.push('repeat');}
    }
  }else assert.equal(submission,g.sha256);
  results[entry]=issues;
}
assert.deepEqual(Object.keys(results).filter(k=>results[k].length).sort(),Object.keys(rules.defects).sort());
assert.deepEqual(Object.keys(results).filter(k=>!results[k].length).sort(),Object.keys(rules.controls).sort());
assert.equal(get('routing/post/t14.json').id,'t13');
assert(get('escalation/calibration/r09.json').evidence.endpoints.types.shortcuts.some(x=>x.includes('as LensReply')));
for(const id of ['s10','r08','r11','r12'])assert(get(`repair/host/${id}.json`).production.some(x=>x.includes('DiagramLensView.tsx(90,60): error TS2345')));
for(const id of ['r13','r20']){const p=get(`repair/follow/${id}.json`);assert.equal(p.input,p.sha256);assert.equal(get(`repair/after/${id}.json`).unicode,false)}
assert.deepEqual(['e04','e05','e06'].map(id=>{const m=get(`escalation/mixed/${id}.json`);return m.number?'show':m.text.includes('cannot show')?'warn':'drop'}),['show','warn','drop']);
console.log(results);
