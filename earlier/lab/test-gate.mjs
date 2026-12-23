import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {tasks}=JSON.parse(readFileSync(new URL('results.json',import.meta.url)));
const records=[];
function check(task,run,exitCode){
  const result=spawnSync(process.execPath,[fileURLToPath(new URL('gate.mjs',import.meta.url)),task,run],{encoding:'utf8'});
  assert.equal(result.status,exitCode,result.stderr+result.stdout);
  const record=JSON.parse(result.stdout);
  assert.equal(record.verdict,['Pass','Reject','Incomplete'][exitCode]);
  records.push(record);
  return record;
}
for(const [task,t] of Object.entries(tasks)){
  for(const row of t.records){
    const missed=row.results.filter(r=>!r.pass).map(r=>r.name);
    const result=check(task,row.id,missed.length?1:0);
    assert.deepEqual(result.failures,missed);
  }
}
check('june','base',0);
assert.equal(check('june','merged',1).failures.length,12);
check('hub','absent',2);
console.log(JSON.stringify(records,null,2));
