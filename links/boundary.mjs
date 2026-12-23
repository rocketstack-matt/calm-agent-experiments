// Repeat the frozen missing-file test, changing only the Maven project boundary.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {compile,sha} from './plan.mjs';
import {execFileSync} from 'node:child_process';
const lab=import.meta.dirname,id=process.argv[2],first=process.argv[3]==='extract';
const root=join(process.env.CANVAS_RUNS,'check-'+id+(first?'-extract':'-initial'));
const out=join(lab,first?'extract-boundary':'boundary');
const read=file=>fs.readFileSync(join(lab,file),'utf8');
const original=read('notation.mjs'),line="for(const path of ['.nvmrc'";
assert(original.includes(line));
const temp=join(lab,`probe-${id}.mjs`);
const sha256=sha(execFileSync('git',['diff','--cached','--full-index','--binary','HEAD'],{cwd:root,maxBuffer:32e6}));
const before=JSON.parse(read((first?'extract-new/':'replay-new/')+id+'.json'));
assert.equal(sha256,before.sha256);
fs.writeFileSync(temp,original.replace(line,`fs.mkdirSync(join(temp,'.mvn'));${line}`),{flag:'wx'});
try{
 const {notation}=await import(temp);
 const after=notation(root,compile(join(lab,'inputs',first?'extract':'whole')));
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(join(out,id+'.json'),JSON.stringify({id,sha256,before:before.evidence.notation.ok,after},null,2)+'\n');
 console.log(id,before.evidence.notation.ok,after.ok);
}finally{fs.unlinkSync(temp)}
