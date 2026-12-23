import {read,root,save} from './coding.mjs';
import {teams,doc,pathFor,arch,reference,initial,delta,exact,gold,judgeReview,versions,modelFor} from './history.mjs';
import {markdown,compact,projectCheck} from './records.mjs';
import {fixture} from './permission.mjs';
import {resolve,join,basename} from 'node:path';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
export function audit(){
  const review=read('stage4');
  const summary=teams.map(({id,arm,lane})=>{
    assert.equal(doc(id,0),initial(arm));
    const s=review.find(r=>r.id===id),response=JSON.parse(s.record);
    assert.deepEqual(s.score,judgeReview(response));
    const snapshots=versions.map((v,i)=>{
      const raw=doc(id,i),data=arm==='calm'?compact(raw):markdown(arm,raw);
      if(arm==='calm')for(const r of JSON.parse(raw).relationships){
        const c=r['relationship-type'].connects;assert.equal(r['unique-id'],c.source.node+'-'+c.destination.node);
      }
      const expected=reference(i),nodes=delta(expected.nodes.map(String),data.nodes.map(String)),edges=delta(expected.edges,data.edges);
      const unbound=data.edges.filter(e=>e.split('>').some(x=>!data.nodes.some(n=>n[0]===x)));
      const stale=data.nodes.filter(([n,,p])=>p!==`src/${n}.mjs`||!expected.nodes.some(z=>z[0]===n));
      const local=data.edges.filter(e=>e.split('>').some(n=>['archive','visibility','live','history'].includes(n)));
      const owner=read('stage'+(i||1)).find(r=>r.id===id);
      if(i)assert.equal(owner.model,modelFor(lane,i));
      return {release:i,src:basename(pathFor(id,i)),editor:i?owner.model:null,ms:i?owner.ms:0,local,nodes,edges,unbound,stale,ok:exact(nodes)&&exact(edges),direct:projectCheck(data),faithful:exact(delta(local,response.diagrams[i]))};
    });
    const {nodes,edges}=arm==='calm'?compact(doc(id,3)):markdown(arm,doc(id,3));
    const callers=(target)=>edges.filter(e=>e.endsWith('>'+target)).map(e=>e.split('>')[0]);
    function affected(target){
      const seen=new Set([target]);for(const n of seen)for(const caller of callers(n))seen.add(caller);
      return nodes.filter(([n,role])=>role==='entry'&&seen.has(n)).map(z=>z[0]);
    }
    const wanted={diagrams:snapshots.map(z=>z.local),live:affected('live'),history:affected('history'),
      files:nodes.filter(([id])=>[...callers('history'),...callers('live')].includes(id)).map(z=>z[2]),
      flag:['counts>visibility','read>history','lists>history','counts>store','alerts>live','live>store'].flatMap((e,i)=>edges.includes(e)?[]:['ABCDEF'[i]])};
    const faithful=snapshots.every(z=>z.faithful)&&['live','history','files','flag'].every(k=>exact(delta(wanted[k],response[k])));
    return {id,arm,lane,snapshots,reviewer:s.model,reviewMS:s.ms,review:s.score,faithful,final:snapshots[3].ok};
  });
  return summary;
}
export async function cliAudit(histories,saveFiles=false){
  const {renderELKDiagram}=await import('@finos/calm-diagram');
  const path=join(root,'checks');mkdirSync(path,{recursive:true});
  const cli=resolve('cli/dist/index.js');
  const write=(name,body)=>writeFileSync(join(path,name),body);
  const put=(name,obj)=>write(name,JSON.stringify(obj,null,2)+'\n');
  function cliRun(name,args){
    const p=spawnSync(process.execPath,[cli,...args,'-o',name+'.json'],{cwd:path,encoding:'utf8'});
    const answer=read('checks/'+name);
    assert.equal(p.status,answer.hasErrors||answer.hasWarnings?1:0,p.stderr+p.stdout);
    return answer;
  }
  const plans=[];
  for(const key of ['ready','conflict','alternative','proposed','prepare'])for(const reverse of [0,1]){
    const name=key+reverse;const {t}=fixture(key,reverse);
    for(const moment of t.moments)moment.details['detailed-architecture']='../../transition/'+moment.details['detailed-architecture'];
    put(name+'.timeline.json',t);
    const v=cliRun(name+'-strict',['validate','--strict','--timeline',name+'.timeline.json']);
    plans.push({key,reverse,ok:!v.hasErrors&&!v.hasWarnings,issues:[...v.jsonSchemaValidationOutputs,...v.spectralSchemaValidationOutputs].map(e=>e.message)});
  }
  const designs=[];
  for(const h of histories.filter(h=>h.arm==='calm')){
    const t={$schema:'https://calm.finos.org/release/1.4/meta/calm-timeline.json','current-moment':'v3',moments:[]};
    for(const {release:i,src,direct} of h.snapshots){
      const file='../records/'+src,key=h.id+'-v'+i;
      const args=['validate','--strict','-a',file];
      const a=cliRun(key+'-strict',args),b=cliRun(key+'-pattern',[...args,'-p','../../transition/direct-store.pattern.json']);
      assert.equal(!b.hasErrors&&!b.hasWarnings,direct);
      designs.push({key,valid:!a.hasErrors&&!a.hasWarnings,direct});
      t.moments.push({'unique-id':'v'+i,'node-type':'moment',name:'Version '+i,description:['Before','Rename','Split','Retire'][i],...i?{predecessor:'v'+(i-1)}:{},'valid-from':'2026-0'+(i+1)+'-01',details:{'detailed-architecture':file}});
      const svg=await renderELKDiagram(JSON.parse(doc(h.id,i)),{direction:'RIGHT'});
      assert.match(svg,/<svg/);assert.doesNotMatch(svg,/<script|\bonload=/i);write(key+'.svg',svg);
    }
    put(h.id+'.timeline.json',t);
    const v=cliRun(h.id+'-timeline',['validate','--strict','--timeline',h.id+'.timeline.json']);assert(!v.hasErrors&&!v.hasWarnings);
    const diffs=cliRun(h.id+'-diff',['diff','--timeline',h.id+'.timeline.json']);assert.equal(diffs.length,3);
  }
  const result={plans,designs};
  if(saveFiles)save('validation',result);else assert.deepEqual(result,read('validation'));
  console.log(JSON.stringify(result).slice(0,1800));
}
if(process.argv[1]===import.meta.filename){
  const histories=audit();console.table(histories.map(h=>({id:h.id,states:h.snapshots.map(s=>s.ok?'+':'-').join(''),faithful:h.faithful,review:h.review.pass,ms:h.reviewMS})));
  if(process.argv.includes('--cli'))await cliAudit(histories,process.argv.includes('--save'));
}
