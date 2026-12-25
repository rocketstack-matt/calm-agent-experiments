import {appendFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {observe} from './transport.mjs';
import {judge} from './judge.mjs';
const path='calm-hub-extensions/ea-layers';
const spec=JSON.parse(readFileSync('layers.spec.json'));
const at=new Date().toISOString();
const binary=createHash('sha256').update(readFileSync(`${path}/dist/main.js`)).digest('hex');
const answers=await observe(path,spec.cases);
const failures={};
for(const [key,test] of Object.entries(spec.cases)){
 const issues=judge(test,answers[key]);
 if(issues.length)failures[key]=issues;
}
appendFileSync('checks.ndjson',JSON.stringify({at,binary,failures})+'\n');
console.log(`${spec.id}: ${Object.keys(answers).length-Object.keys(failures).length}/${Object.keys(answers).length}`,failures);
if(Object.keys(failures).length)process.exitCode=1;
