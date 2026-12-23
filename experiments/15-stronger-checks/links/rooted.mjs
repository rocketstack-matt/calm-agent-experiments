// Diagnostic, not agent feedback. Run the same module command with its own .mvn root.
import fs from 'node:fs';
import {join} from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {sha} from './plan.mjs';
const lab=import.meta.dirname,base=process.env.CANVAS_RUNS,id=process.argv[2];
const first=process.argv[3]==='extract',key=id+(first?'-extract':'-initial');
const root=join(base,'check-'+key),temp=fs.mkdtempSync(join(base,'rooted-'));
const out=join(lab,first?'extract-rooted':'rooted');
const read=f=>JSON.parse(fs.readFileSync(join(lab,f+'.json')));
const file='calm-diagram/src/lens/core.json',source=join(temp,file);
const target=join(temp,'calm-hub/target/classes/META-INF/calm-extensions/notations/core.json');
const hash=f=>fs.existsSync(f)?sha(fs.readFileSync(f)):null;
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:32e6});
const sha256=sha(git('diff','--binary','--full-index','--cached','HEAD'));
assert.equal(sha256,read('patches/'+key).sha256);
const args=['-o','-B','-f','calm-hub/pom.xml','-Pserver-only','process-resources'];
function build(){
 const {stdout,stderr,status,signal}=spawnSync(join(temp,'mvnw'),args,{cwd:temp,timeout:120000,encoding:'utf8'});
 const log=(stdout+'\n'+stderr).replaceAll(temp,'<repo>').replaceAll(base,'<trials>');
 const diagnostics=log.split('\n').filter(l=>/^\[ERROR\]|\[INFO\] BUILD |core\.json/.test(l)).slice(0,15).map(l=>l.slice(0,320));
 return {exit:status,signal,diagnostics,hash:hash(target)};
}
try{
 git('checkout-index','-a','--prefix='+temp+'/');
 const sourceHash=hash(source),present=build();
 fs.rmSync(join(temp,'calm-hub/target'),{recursive:true,force:true});fs.rmSync(source,{force:true});
 const missing=build();
 const ok=!!sourceHash&&present.exit===0&&present.hash===sourceHash&&missing.exit===1&&missing.diagnostics.some(s=>s.includes('core.json'));
 const record={id,sha256,args,sourceHash,present,missing,ok};
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(join(out,id+'.json'),JSON.stringify(record,null,2)+'\n');
 console.log(id,ok,present.exit,missing.exit);
}finally{fs.rmSync(temp,{recursive:true,force:true})}
