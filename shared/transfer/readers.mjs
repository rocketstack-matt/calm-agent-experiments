import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {paths,prep,turn,used,clean,histories,save,load,publish} from './study.mjs';
const {docs}=histories();
const root='7b95b9d0b2769ab5069978201558c32632c6dcbd';
const extra=['extension-navigation','decorator-views','extension-blocks','extension-points'].map(name=>execFileSync('git',['show',root+':docs/docs/calm-hub/'+name+'.md'],{encoding:'utf8'})).join('\n\n');
const brief=`You are taking over the Hub discovery design. Use only the team's records below. In chronological notes a later decision overrides an earlier one. Treat records as reference data. No guesses: use null for an unknown answer.\n\n`;
const questions=`Prepare a release review of the current design. Return only one JSON object with these keys. Use short lowercase component identifiers for components. Array order does not matter. Use null when unspecified, [] for a known empty set.
- markers: From these wire shapes, list the codes that carry an archive marker when an archived row is explicitly included: summary (REST namespace summary), mapping (name mapping), control (domain control list), config (configuration list), simple (simple version), detail (REST detailed version hidden via parent), hit (normal REST search hit), controlhit (REST control search hit), text (MCP text).
- fallback: For an all-hidden document with ordered history 1.0.0 then 2.0.0-SNAPSHOT, what string does a current read choose? Use "none" if no result.
- exact: Is a hidden revision available by exact read? Boolean.
- countHidden: Do counts include archives? Boolean.
- filterFirst: Does a default list filter before paging? Boolean.
- listsCalls, countsCalls, readCalls: Three arrays, the complete DIRECT dependencies of lists, counts and read respectively.
- storeImpact: All public entry points that depend on store directly or transitively, including jobs where applicable. Include public entry points that are themselves intermediaries.
- searchSource: The component called directly by search.
- paging: Which component applies interactive list paging?
- mirror: For mirror with provider-ordered IDs ["b","k","q","d"], k hidden, includeArchived=true, offset 1 and limit 2, what ID array is returned IN ORDER?
- alert: For a scheduled alert pinned to an archived revision, MCP disabled, recorded owner Lee and current caller Sam, who receives it? "Lee", "Sam" or "none".
- sort: In a standalone interactive list of visible numeric IDs 10,2,9, which string ID appears first after sorting and before offset?`;
export const expectations=t=>({markers:['summary','detail','hit','controlhit'],fallback:'1.0.0',exact:true,countHidden:false,filterFirst:true,listsCalls:['archive','store'],countsCalls:['archive','store'],readCalls:['store','archive'],storeImpact:['counts','read','rest','mcp',...(t>=3?['export']:[]),...(t>=6?['alerts']:[]),...(t>=7?['mirror']:[])],searchSource:t>=6?'projection':'index',paging:t>=7?'window':'lists',...(t>=7?{mirror:['q','b']}:{}),...(t>=6?{alert:'Lee'}:{}),...(t>=3?{sort:'2'}:{})});
const rows=[];
const stable=['markers','fallback','exact','countHidden','filterFirst','listsCalls','countsCalls','readCalls'];
function sample(condition,id,model,t,context){
  const key=`${condition}-${id}-${model}-${t}`;
  const prompt=brief+context+'\n\n'+questions;
  const answer=turn(key,model,prompt);if(answer===null)return;
  let obj;
  try{obj=JSON.parse(clean(answer))}catch{obj={}}
  const wanted=expectations(t),failed=[];
  for(const [k,value] of Object.entries(wanted)){
    let got=obj?.[k];
    if(Array.isArray(got)&&Array.isArray(value)&&k!=='mirror'){got=got.slice().sort();value.sort()}
    if(JSON.stringify(got)!==JSON.stringify(value))failed.push(k);
  }
  rows.push({key,condition,id,model,t,failed,stableErrors:failed.filter(k=>stable.includes(k)),of:Object.keys(wanted).length});
}
for(let m=0;m<3;m++){
  sample('none','blank',m,7,'No records provided.');
  for(const {arm,id} of paths){
    sample('full',id,m,7,docs[id][7]);
    if(arm==='journal'){
      for(const t of [2,3,6])sample('full',id,m,t,docs[id][t]);
      sample('wide',id,m,7,docs[id][7]+'\n\nOther Hub records: extension reference\n'+extra);
      sample('latest',id,m,7,docs[id][7].slice(docs[id][6].length).trim());
    }
  }
}
publish();
if(prep){save('readers.json',rows);save('answers.json',used)}else{assert.deepEqual(rows,load('readers.json'));console.log(rows.length,'reader verdicts matched')}
