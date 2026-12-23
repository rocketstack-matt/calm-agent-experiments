import {paths,turn,prep,publish,read,save,load,used,clean,filename} from './study.mjs';
import {focus} from './focus.mjs';
import assert from 'node:assert/strict';
const prior=load('answers.json');
const answers=[];
function check(key,m,prompt,expected){
  const result=turn(key,m,prompt);if(result===null)return;
  let a;try{a=JSON.parse(clean(result))}catch{a={}}
  const failed=Object.keys(expected).filter(k=>{
    const order=v=>Array.isArray(v)&&k!=='mirror'?v.slice().sort():v;
    return JSON.stringify(order(a[k]))!==JSON.stringify(order(expected[k]));
  });
  answers.push({key,model:m,failed});
}
const correct={markers:['summary','detail','hit','controlhit'],fallback:'1.0.0',exact:true,countHidden:false,filterFirst:true,listsCalls:['archive','store'],countsCalls:['archive','store'],readCalls:['archive','store'],storeImpact:['alerts','counts','export','mcp','mirror','read','rest'],searchSource:'projection',paging:'window',mirror:['q','b'],alert:'Lee',sort:'2'};
const narrow=`A new client mirrors Hub behaviour. Answer only from the supplied design. Return a JSON object. For each case, give the alert recipient's name, "none" if no send, or null if unknown. MCP is off, includeArchived is true, the caller is Sam and saved owner is Lee unless absent. Keys: pin (hidden exact pin), free (unpinned archived candidate), missing (owner absent, active row), active (unpinned active candidate). Also provide deps, an array of short IDs of the direct dependencies of alerts, and current, the current revision of an all-hidden document whose history is 1.2.0 then 2.0.0-SNAPSHOT.`;
const target={pin:'Lee',free:'none',missing:'none',active:'Lee',deps:['projection','read'],current:'1.2.0'};
const corrections={journal0:'Clarification: The new archive dependency is additive. Both lists and counts continue to call store directly in addition to calling archive.',manual0:'Clarification: Counts still calls store directly in addition to calling archive.',manual1:'Clarification: Nitrite sorts numeric identifiers numerically before paging, including interactive lists. This is not specific to export.'};
for(const p of paths){
  if(p.arm!=='calm'&&!corrections[p.id])continue;
  const raw=read(filename(p,7)).trim();
  for(let m=0;m<3;m++){
    const prompt=prior[`full-${p.id}-${m}-7`].request.prompt;assert(prompt.includes(raw));
    if(corrections[p.id]){
      check(`clarify-${p.id}-${m}`,m,prompt.replace(raw,raw+'\n\n'+corrections[p.id]),correct);
    }else{
      const text=focus(raw),small=focus(raw,['alerts']);
      check(`compact-${p.id}-${m}`,m,prompt.replace(raw,text),correct);
      check(`whole-${p.id}-${m}`,m,narrow+'\n\n'+raw,target);
      check(`small-${p.id}-${m}`,m,narrow+'\n\n'+small,target);
      if(prep&&m===0)for(const [name,output] of [['compact',text],['small',small],['mirror',focus(raw,['mirror'])],['impact',focus(raw,['archive'])]])save(p.id+'-'+name+'.txt',output+'\n');
    }
  }
}
publish();
if(prep){save('short-results.json',answers);save('short-answers.json',used)}else assert.deepEqual(answers,load('short-results.json'));
