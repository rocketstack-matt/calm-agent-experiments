import {execFileSync,spawnSync} from 'node:child_process';
import fs from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sha} from './plan.mjs';
const lab=import.meta.dirname,root=process.env.CANVAS_RUNS,rows=JSON.parse(fs.readFileSync(join(lab,'allocation.json')));
const args=['--test','scripts/build-workflow-paths.test.mjs'];
const results=['original',...rows.map(r=>r.id)].map(id=>{
 const original=id==='original',cwd=join(root,original?'holdout-base':`check-${id}-extract`);
 const hash=sha(execFileSync('git',['diff','--cached','--full-index','--binary','HEAD'],{cwd,maxBuffer:32e6}));
 assert.equal(hash,original?sha(''):sha(fs.readFileSync(join(lab,'patches',id+'-extract.patch'))));
 const p=spawnSync('node',args,{cwd,encoding:'utf8',timeout:45000});
 const output=(p.stdout+p.stderr).replaceAll(cwd,'<repo>');
 const details=output.split('\n').filter(l=>/^(ℹ (?:pass|fail)|\s*✖ .*\.yml|\s*[+-]\s+')/.test(l)).map(l=>l.trim().replace(/ \([0-9.]+ms\)$/,''));
 assert(details.some(l=>l.startsWith('ℹ pass')));
 return {id,hash,exit:p.status,details};
});
fs.writeFileSync(join(lab,'paths.json'),JSON.stringify({args,results},null,2)+'\n',{flag:'wx'});
console.log(results[0],results.filter(r=>JSON.stringify(r.details)!==JSON.stringify(results[0].details)));
