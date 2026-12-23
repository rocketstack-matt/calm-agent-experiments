// Retrospective only. No output from this run goes back to a coding agent.
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {paths,pin} from './setup.mjs';
import assert from 'node:assert/strict';
const here=fileURLToPath(new URL('.',import.meta.url));
const root=resolve(process.argv[2]);
const sources='calm-hub/src/main/java';
const git=(...args)=>execFileSync('git',args,{maxBuffer:20000000});
const base=git('archive',pin,sources);
const rows=[];
for(const {id} of paths){
  const dir=mkdtempSync(resolve(root,'audit-'));
  try{
    execFileSync('tar',['-xf','-'],{cwd:dir,input:base});
    const patch=resolve(here,`${id}-r2.patch`);
    // Do not let git apply discover a containing repository.
    const options={cwd:dir,env:{...process.env,GIT_CEILING_DIRECTORIES:root}};
    execFileSync('git',['apply','--whitespace=nowarn','--include='+sources+'/*',patch],options);
    const changes=JSON.parse(readFileSync(resolve(here,`${id}-r2-capture.json`))).changes;
    const modified=changes.filter(c=>c.file.startsWith(sources+'/'));
    assert(modified.length>0);
    for(const {file} of modified){
      const original=execFileSync('git',['ls-tree',pin,'--',file],{encoding:'utf8'}).split(/\s/)[2];
      assert.notEqual(git('hash-object',resolve(dir,file)).toString().trim(),original,file);
    }
    const response=execFileSync('node',[resolve(here,'check.mjs'),'2'],{...options,encoding:'utf8'}).trim();
    const warnings=response.startsWith('No source warnings.')?[]:response.split('\n');
    const report=JSON.parse(readFileSync(resolve(here,id+'-r2.json')));
    const misses=report.cases?.filter(c=>!c.pass).map(c=>c.group+' / '+c.name)??null;
    rows.push({id,warnings,misses});
  }finally{rmSync(dir,{recursive:true,force:true})}
}
console.log(JSON.stringify(rows,null,2));
