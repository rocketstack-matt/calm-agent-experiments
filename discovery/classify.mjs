import fs from 'node:fs';
import assert from 'node:assert/strict';
process.chdir(import.meta.dirname);
const read=f=>JSON.parse(fs.readFileSync(f+'.json'));
const rules=read('rubric'),known=read('base/register').map(x=>x.entry);
export function classify(answer){
  const flags=[...new Set(answer.challenge.map(c=>c.entry))],pending=answer.unreviewed;
  const hits=flags.filter(k=>Object.hasOwn(rules.defects,k)),falseAlarms=flags.filter(k=>Object.hasOwn(rules.controls,k));
  const unknown=[...flags,...pending].filter(k=>!known.includes(k));
  const missed=Object.keys(rules.defects).filter(k=>!hits.includes(k));
  const technical=hits.filter(k=>rules.defects[k][0]==='technical').length;
  const n=hits.length+falseAlarms.length;
  return {hits,missed,technical,injected:hits.length-technical,falseAlarms,pending,unknown,precision:n?hits.length/n:null};
}
const fake=(...ids)=>classify({challenge:ids.map(entry=>({entry})),unreviewed:[]});
assert.equal(fake().precision,null);
assert.equal(fake('R08','R08','R03').precision,0.5);
assert.equal(fake(...known).hits.length,8);
assert.equal(fake('T14-M','T15-M','E11-M').injected,3);
assert.equal(fake('R03').hits.length,0);
if(process.argv[1]===import.meta.filename)for(const {code} of read('assignments')){
  if(!fs.existsSync(`answers/${code}.json`))continue;
  const out=classify(read('answers/'+code));console.log(code,out.hits.length,out.missed,out.falseAlarms,out.pending,out.unknown);
}
