import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {pin,paths,hash,allocation} from './setup.mjs';

const [root,...ids]=process.argv.slice(2);
for(const id of ids){
  const info=paths.find(p=>p.id===id);assert(info);
  const cwd=resolve(root,'s'+id.slice(1));
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:10000000});
  const output=name=>new URL(`${id}-r2.${name}`,import.meta.url);
  const local=file=>readFileSync(resolve(cwd,'sandbox',file),'utf8');
  assert.equal(git('rev-parse','HEAD').trim(),pin);
  assert(!existsSync(output('patch')));
  assert.equal(hash(local('brief.md')),info.briefHash);
  assert.equal(hash(local(info.format==='guide'?'direction.md':'direction.json')),info.directionHash);
  const staged=git('diff','--cached','--binary','HEAD');
  const originalIndex=hash(staged)===allocation.patchHash;
  const inherited=execFileSync('git',['write-tree'],{cwd,encoding:'utf8'}).trim();
  git('add','-A');
  const patch=git('diff','--cached','--binary','HEAD');
  const log=existsSync(resolve(cwd,'sandbox/tests.log'))?local('tests.log'):'';
  const changeList=ref=>git('diff','--cached','--name-only',ref).trim().split('\n').filter(Boolean);
  const files=changeList('HEAD'),edits=originalIndex?changeList(inherited):null;
  const record={id,originalIndex,files,edits,patchHash:hash(patch),local:log.match(/BUILD (SUCCESS|FAILURE)/)?.[1]??'unknown',tests:log.match(/Tests run: \d+, Failures: \d+, Errors: \d+, Skipped: \d+\s*$/gm)?.at(-1)?.trim()??null};
  writeFileSync(output('patch'),patch);
  writeFileSync(output('capture.json'),JSON.stringify(record,null,2)+'\n');
  console.log(id,record.local,record.tests,files.length,edits?.length??'index changed',files.filter(x=>!x.startsWith('calm-hub/')&&!x.startsWith('docs/')));
}
