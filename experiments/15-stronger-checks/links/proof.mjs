import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {compile,sha} from './plan.mjs';

// Offline review of the two additions in the extraction step, not a handover authorisation.
const read=file=>readFileSync(join(import.meta.dirname,file));
const json=file=>JSON.parse(read(file+'.json'));
export function assess(plan,receipt,owner){
 assert.deepEqual(receipt.key.plan,plan,'Check belongs to another step or input');
 assert.equal(receipt.key.tool,'b36d470b50377cbd655d748d69ce9a62308187b0a20ab2951ca9d49a2ede09a1');
 assert.equal(receipt.key.tree,owner.tree,'Check belongs to a different tree');
 const {sourceHash,duplicate,present,missing}=receipt.evidence.notation;
 const original='c40d3b6358db3791e578f91f8c5503fabe24b39bb2542f6e2d6236e19f6f6237';
 const files=['fitShape','layoutLens','ShapeParts'].map(fn=>owner.origins[fn]);
 const probes={
  'hub-uses-drawing':()=>owner.standalone.exit!==0||owner.consumer.exit!==0||files.some(f=>!f?.length)?'UNKNOWN':
    files.flat().every(p=>p.startsWith('calm-diagram/'))?'PASS':'FAIL',
  'backend-uses-drawing':()=>present.exit==null||missing.exit==null?'UNKNOWN':
    sourceHash===original&&duplicate===false&&present.exit===0&&present.hash===original&&missing.exit===1&&missing.error.some(s=>/core\.json/i.test(s))?'PASS':'FAIL'
 };
 const links=plan.links.filter(id=>id!=='web-uses-host');
 assert.deepEqual(links,Object.keys(probes));
 const additions=Object.fromEntries(links.map(id=>[id,probes[id]() ]));
 const status=Object.values(additions).includes('UNKNOWN')?'UNKNOWN':Object.values(additions).includes('FAIL')?'FAIL':'PASS';
 return {additions,status};
}
export function replay(id){
 const cell=json('allocation').find(c=>c.id===id&&c.route==='s');
 assert(cell,'Choose a staged submission from allocation.json');
 const first=json(`patches/${id}-extract`),owner=json(`ownership/${id}`);
 assert.equal(first.sha256,sha(read(`patches/${id}-extract.patch`)));
 assert.equal(owner.sha256,first.sha256);
 const receipt=first.advice.filter(a=>a.event==='result').at(-1);
 if(!receipt)return {id,status:'UNKNOWN',reason:'No extraction receipt. Run the checks on this tree.'};
 if(receipt.key.tree!==owner.tree)return {id,status:'UNKNOWN',reason:'The submission changed after the last check.'};
 const plan=compile(join(import.meta.dirname,'inputs/extract'),cell.arm.replace('+',''));
 return {id,tree:owner.tree,format:plan.format,...assess(plan,receipt,owner),runtimeNotExercised:['web-uses-host']};
}
if(process.argv[1]&&resolve(process.argv[1])===import.meta.filename){
 try{
  const r=replay(process.argv[2]?.toLowerCase());
  console.log(JSON.stringify(r,null,2));process.exitCode={PASS:0,FAIL:1,UNKNOWN:2}[r.status];
 }catch(e){console.error('UNKNOWN:',e.message);process.exitCode=2}
}
