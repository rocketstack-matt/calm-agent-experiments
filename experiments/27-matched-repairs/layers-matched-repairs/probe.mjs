// Exploratory only. These examples were not included in the frozen score.
import {readFileSync,writeFileSync} from 'node:fs';
import {observe} from './tools/transport.mjs';
import {judge} from './tools/judge.mjs';
import assert from 'node:assert/strict';
const read=file=>JSON.parse(readFileSync(file));
const cases={};
for(const view of ['layered','application'])for(const origin of ['asset','asset-first']){
 const id=origin+'-'+view;
 const t=read('layers.spec.json').cases[id];
 t.given.document.nodes.find(n=>n['unique-id']==='quote')['node-type']='system';
 cases[id]=t;
}
const offline=process.argv[2]==='offline';
const records=offline?read('observations.json'):{};
const runs=[...read('R-results.json'),...read('S-results.json')];
const summary=[];
for(const {run,arm,base} of [{run:'reference'},...runs]){
 const path=run==='reference'?'../extensions-next/reference/lab':`graded/${run}/source`;
 if(!offline)records[run]=await observe(path+'/calm-hub-extensions/ea-layers',cases);
 const failed=Object.entries(cases).filter(([k,t])=>judge(t,records[run][k]).length).map(([k])=>k);
 const obs=read(run==='reference'?'calibration/reference.json':`graded/${run}/answers.json`).replies;
 const database=obs.database.data.graph.nodes.find(n=>n.calm.includes('db')).tags.at(-1);
 const row={run,arm,base,database,systemAccessFailures:failed};
 if(run.startsWith('S')){
  row.labels=obs['next-limit65'].data.graph.edges.map(e=>e.label??null);
  const merged=obs['next-opposite-layered'];
  const prior=read(`graded/${runs.find(r=>r.run===run).source}/answers.json`).replies;
  const original=read('holdouts.json').next['opposite-layered'];
  original.expect.edges=original.expect.edges.flatMap(e=>e.relationship.map(relationship=>({...e,relationship})));
  assert.deepEqual(judge(original,prior['next-opposite-layered']),[]);
  row.oldJudge=judge(original,merged);
  assert.ok(row.oldJudge.length);
  const expanded=structuredClone(merged);
  expanded.data.graph.edges=expanded.data.graph.edges.flatMap(e=>e.calm.map(id=>({...e,calm:[id]})));
  assert.deepEqual(judge(original,expanded),[]);
  const diff=Object.keys(prior).filter(id=>!id.startsWith('next-')&&JSON.stringify(prior[id].data.graph)!==JSON.stringify(obs[id].data.graph));
  row.changedGraphs=diff;
 }
 summary.push(row);
}
if(!offline){writeFileSync('observations.json',JSON.stringify(records));writeFileSync('diagnostics.json',JSON.stringify(summary,null,2)+'\n');}
else assert.deepEqual(JSON.parse(JSON.stringify(summary)),read('diagnostics.json'));
console.table(summary.map(r=>[r.run,r.database,r.systemAccessFailures.length,r.labels?.join('|'),r.changedGraphs?.length]));
