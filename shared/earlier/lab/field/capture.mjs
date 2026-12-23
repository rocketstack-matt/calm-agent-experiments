import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pin,paths} from './setup.mjs';
import assert from 'node:assert/strict';
const here=fileURLToPath(new URL('.',import.meta.url));
const [root,rev,...ids]=process.argv.slice(2);
const stage=Number(rev);
assert([1,2].includes(stage));
for(const id of ids){
  const info=paths.find(p=>p.id===id);assert(info);
  const dir=resolve(root,stage===1?id:id.replace('t','s'));
  const run=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',maxBuffer:10000000});
  const label=`${id}-r${stage}`,path=resolve(here,label+'.patch');
  const read=file=>existsSync(resolve(dir,'sandbox',file))?readFileSync(resolve(dir,'sandbox',file),'utf8'):'';
  assert.equal(run('rev-parse','HEAD').trim(),pin);
  assert(!existsSync(path),label+' already captured');
  run('add','-A');
  const patch=run('diff','--cached','--binary','HEAD');
  const changes=run('diff','--cached','--numstat','HEAD').trim().split('\n').filter(Boolean).map(row=>{const [add,del,file]=row.split('\t');return {add:+add,del:+del,file}});
  const log=read('tests.log');
  const audit=read(`audit-${stage}.jsonl`).trim().split('\n').filter(Boolean).map(x=>JSON.parse(x).problems);
  const record={...info,stage,changes,audit,queries:read(`queries-${stage}.txt`).trim().split('\n').filter(Boolean),local:log.match(/BUILD (SUCCESS|FAILURE)/)?.[1]??'unknown',tests:log.match(/Tests run: \d+, Failures: \d+, Errors: \d+, Skipped: \d+\s*$/gm)?.at(-1)?.trim()??null};
  console.log(label,changes.length,record.local,record.tests,record.audit.map(a=>a.length),changes.map(c=>c.file).filter(f=>!/^calm-hub\/(src\/.*\.java|AGENTS.md|README.md)$|^docs\/docs\/calm-hub\//.test(f)));
  writeFileSync(path,patch);
  writeFileSync(resolve(here,label+'-capture.json'),JSON.stringify(record,null,2)+'\n');
  if(stage===1){
    const next=resolve(root,id.replace('t','s'));assert(!existsSync(next));
    execFileSync('cp',['-a',resolve(root,'template'),next]);
    execFileSync('git',['update-index','--refresh'],{cwd:next});
    if(patch)execFileSync('git',['apply','--index','--whitespace=nowarn',path],{cwd:next});
    assert.equal(execFileSync('git',['diff','--cached','--binary','HEAD'],{cwd:next,encoding:'utf8'}),patch);
    execFileSync('node',[resolve(here,'setup.mjs'),resolve(root,'validation'),'2',id]);
    renameSync(resolve(root,'validation',id,'sandbox'),resolve(next,'sandbox'));
    // Bound concurrent test JVMs on the shared host without changing the suite.
    const test=resolve(next,'sandbox','test.sh');
    writeFileSync(test,`exec 9>../maven-${Number(id.slice(1))%4}.lock\nflock 9\n`+readFileSync(test,'utf8'));
  }
}
