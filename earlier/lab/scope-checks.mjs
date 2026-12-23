import assert from 'node:assert/strict';
import {isDeepStrictEqual as eq} from 'node:util';

const flow=(id,name)=>({...id&&{'unique-id':id},name,description:name,transitions:[1,2].map(i=>({'relationship-unique-id':'edge-'+i,'sequence-number':i,description:'call'}))});
const a=flow('pay','payment'),b=flow('pay','other'),c=flow('bill','billing'),d=flow('lost','removed'),e=flow('found','added'),m=flow(null,'missing');
const x={...c,description:'edit'},y={...c,transitions:c.transitions.toReversed()};
const reorder=Object.fromEntries(Object.entries(c).reverse());
const arch=(flows,extra={})=>({nodes:[],relationships:[],...flows&&{flows},...extra});
const cases=[
  ['Add and remove',[d],[e],[],[e],[d]],
  ['Transition order',[c],[y],[],[],[],[{original:c,updated:y}]],
  ['Key order',[c],[reorder],[],[],[],[],[c]],
  ['Missing IDs',[m],[m],[m,m]],
  ['Duplicate before',[a,b],[a],[a,b,a]],
  ['Duplicate after',[a],[a,b],[a,a,b]],
  ['Two equal duplicates',[a,a],[b,b],[a,a,b,b]],
  ['Mixed edits',[b,c,d,a],[x,e,a],[b,a,a],[e],[d],[{original:c,updated:x}]],
  ['No flows',[],[],[]]
];
function equalBag(actual,expected){
  const left=expected.slice();
  if(!Array.isArray(actual)||actual.length!==expected.length)return false;
  for(const f of actual){const i=left.findIndex(x=>eq(x,f));if(i<0)return false;left.splice(i,1);}
  return !left.length;
}
export async function check(api,level){
  const results=[];
  const run=async(name,fn)=>{
    try{assert(await fn());results.push({name,pass:true});}
    catch(error){results.push({name,pass:false,reason:error.message.slice(0,200)});}
  };
  for(const [name,left,right,bad,add=[],remove=[],edit=[],same=[]] of cases){
    await run(name,()=>{
      const [p,q]=structuredClone([left,right]);
      const z=level===1?api.compareFlows(p,q):api.diffArchitectures(arch(p),arch(q));
      return equalBag(level===1?z.invalid:z.invalidItems?.flows??[],bad)&&equalBag(z.flowsAdded,add)&&equalBag(z.flowsRemoved,remove)&&equalBag(z.flowsModified,edit)&&equalBag(z.flowsSame,same);
    });
  }
  if(level===1)return results;
  const moments={moments:[[c],[x],[a,b]].map((flows,i)=>({'unique-id':'m'+i,details:{'detailed-architecture':arch(flows)}}))};
  await run('Existing invalid categories',()=>{
    const z=api.diffArchitectures(arch([m],{nodes:[{name:'N'}],relationships:[{name:'R'}]}),arch());
    return eq(z.invalidItems.nodes,[{name:'N'}])&&eq(z.invalidItems.relationships,[{name:'R'}])&&eq(z.invalidItems.flows,[m])&&!('invalid' in z);
  });
  await run('Omitted flow arrays',()=>eq(api.diffArchitectures(arch(),arch([a])).flowsAdded,[a]));
  await run('Other changes survive',()=>api.diffArchitectures(arch(),arch([e],{nodes:[{'unique-id':'n'}],adrs:['adr']})).nodesAdded[0]['unique-id']==='n');
  await run('Adjacent moments',async()=>{
    const [first,second]=await api.diffTimelineAdjacent(moments);
    return eq(first.diff.flowsModified,[{original:c,updated:x}])&&eq(second.diff.invalidItems.flows,[a,b]);
  });
  if(level===2)return results;
  const report=(left,right,format='summary')=>api.diffDocuments(arch(left),arch(right),{format});
  const row=(s,plus,minus,mod,same)=>s.replace(/\s/g,'').includes(`Flows:+${plus}-${minus}~${mod}=${same}`);
  for(const [name,left,right,signal] of [['Added',[],[a],true],['Removed',[c],[],true],['Edited',[c],[x],true],['Invalid only',[a],[a,b],true],['Unchanged only',[c],[c],false]]){
    await run(name+' signal',()=>report(left,right).hasChanges===signal);
  }
  await run('No phantom rows',()=>!report().formatted.includes('Flows:')&&!report([],[]).formatted.includes('Flows:'));
  await run('Unchanged row',()=>row(report([c],[c]).formatted,0,0,0,1)&&!report([c],[c]).formatted.includes('bill'));
  await run('Invalid-only counts',()=>{const s=report([a],[a,b]).formatted;return row(s,0,0,0,0)&&/Invalid flows:\s*3\b/.test(s)&&!s.includes('pay')});
  await run('Summary IDs',()=>{const s=report([a,b,d,c],[e,x]).formatted;return row(s,1,1,1,0)&&['found','lost','bill'].every(id=>s.includes(id))&&!s.includes('pay')});
  await run('JSON preserves pairs and invalids',()=>{const z=JSON.parse(report([a,b,c],[a,x],'json').formatted);return eq(z.flowsModified,[{original:c,updated:x}])&&equalBag(z.invalidItems.flows,[a,b,a])});
  await run('Pattern compatibility',()=>{const p={properties:{nodes:{},relationships:{}}};const z=api.diffDocuments(p,p,{format:'summary'});return !z.hasChanges&&!z.formatted.includes('Flows:')});
  await run('Timeline report',async()=>{const pairs=await api.diffTimelineAdjacent(moments);const s=api.formatTimelineDiffs(pairs,'summary');return row(s,0,0,1,0)&&s.includes('m0 -> m1')&&s.includes('m1 -> m2')&&eq(JSON.parse(api.formatTimelineDiffs(pairs,'json'))[0].diff.flowsModified,[{original:c,updated:x}])});
  return results;
}
