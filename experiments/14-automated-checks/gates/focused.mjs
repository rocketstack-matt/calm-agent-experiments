// Post-trial diagnostic. Neither the agents nor score.mjs use this result.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {sha} from './plan.mjs';

const lab=import.meta.dirname;
const read=f=>JSON.parse(readFileSync(join(lab,f+'.json')));
const {rows}=read('report');
const suite=['registry','core-dependencies'].map(s=>`src/webview/features/${s}.test.ts`);
const dir=join(lab,'focused');
const ids=process.argv.slice(2);
if(ids.length){
 mkdirSync(dir,{recursive:true});
 for(const id of ids){
  const row=rows.find(r=>r.id===id);
  assert(row);
  const cwd=join(process.env.CANVAS_RUNS,`check-${id}-initial`);
  execFileSync('git',['diff','--quiet'],{cwd});
  const sha256=sha(execFileSync('git',['diff','--binary','--full-index','--cached','HEAD'],{cwd,maxBuffer:32e6}));
  assert.equal(row.sha256,sha256);
  const args=['test','-w','calm-plugins/vscode','--',...suite,'--maxWorkers=1'];
  const p=spawnSync('npm',args,{cwd,env:{...process.env,NO_COLOR:'1',npm_config_offline:'true'},encoding:'utf8',timeout:90000});
  const log=(p.stdout+'\n'+p.stderr).replaceAll(cwd,'<tree>').replaceAll(process.cwd(),'<root>').replace(/\x1b\[[0-9;]*m/g,'');
  const lines=log.split('\n').map(s=>s.trim());
  const tests=lines.find(s=>/^Tests\s/.test(s));
  assert(tests&&/2 (passed|\(2\))|\(2\)/.test(lines.find(s=>/^Test Files\s/.test(s))),id+': '+log.slice(-600));
  const diagnostics=lines.filter(s=>/^(FAIL |AssertionError:|[+-] +['"])/.test(s)).map(s=>s.slice(0,200)).slice(0,9);
  const result={id,sha256,args,exit:p.status,tests,diagnostics};
  writeFileSync(join(dir,id+'.json'),JSON.stringify(result,null,2)+'\n');
  console.log(id,p.status,tests);
 }
}else{
 const records=rows.map(r=>{
  const x=read('focused/'+r.id),d=read('delivery/'+r.id);
  assert.equal(x.sha256,r.sha256);assert.equal(d.sha256,r.sha256);
  assert.equal(x.id,r.id);assert([0,1].includes(x.exit));
  assert.deepEqual(x.args.slice(4,-1),suite);
  assert.equal(x.exit===0,!x.tests.includes('failed')&&x.tests.includes('passed'));
  return {id:r.id,tool:r.advisory,full:r.primary,focused:x.exit===0,lint:d.lint.ok};
 });
 console.table(records.filter(r=>!r.focused||!r.lint||(r.tool!==r.full)));
 const accepted=records.filter(r=>r.tool&&r.focused&&r.lint);
 console.log('Tool plus two focused files and lint:',accepted.length,'passes;',accepted.filter(r=>!r.full).length,'short of the full assessment;',records.filter(r=>r.full&&!accepted.includes(r)).length,'full passes missed.');
}
