import fs from 'node:fs';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {sha} from './plan.mjs';
import assert from 'node:assert/strict';

const lab=import.meta.dirname,work=process.env.CANVAS_RUNS,id=process.argv[2];
const root=join(work,'check-'+id+'-initial'),tree=fs.mkdtempSync(join(work,'reactor-'));
const asset='META-INF/calm-extensions/notations/core.json';
const source=join(tree,'calm-diagram/src/lens/core.json'),output=join(tree,'calm-hub/target/classes',asset);
const local='calm-hub/src/main/resources/'+asset;
const hash=f=>fs.existsSync(f)?sha(fs.readFileSync(f)):null;
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:32e6});
const sha256=sha(git('diff','--binary','--full-index','--cached','HEAD'));
assert.equal(sha256,JSON.parse(fs.readFileSync(join(lab,'patches',id+'-initial.json'))).sha256);
const args=['-o','-B','-pl','calm-hub','-Pserver-only','process-resources'];
function build(){
 const {stdout,stderr,status,signal}=spawnSync(join(tree,'mvnw'),args,{cwd:tree,timeout:130000,encoding:'utf8'});
 const lines=(stdout+'\n'+stderr).replaceAll(tree,'<tree>').split('\n');
 const diagnostics=lines.filter(l=>/^\[ERROR\]|\[INFO\] BUILD |core\.json/.test(l)).slice(0,12).map(l=>l.slice(0,320));
 return {exit:status,signal,diagnostics,bytes:hash(output)};
}
try{
 git('checkout-index','-a','--prefix='+tree+'/');
 const r={id,sha256,args,original:hash(join(work,'base',local)),source:hash(source),duplicate:fs.existsSync(join(tree,local))};
 r.present=build();
 if(r.source){
  // Change insignificant JSON whitespace. A stale copy has the right meaning but the wrong bytes.
  fs.rmSync(join(tree,'calm-hub/target'),{recursive:true,force:true});
  fs.appendFileSync(source,'\n  \n');r.marker=hash(source);r.changed=build();
  fs.unlinkSync(source);r.stale=build();
 }
 fs.rmSync(join(tree,'calm-hub/target'),{recursive:true,force:true});
 fs.rmSync(join(tree,'calm-diagram'),{recursive:true,force:true});
 r.absent=build();
 fs.mkdirSync(join(lab,'reactor'),{recursive:true});
 fs.writeFileSync(join(lab,'reactor',id+'.json'),JSON.stringify(r,null,2)+'\n');
 console.log(id,r.present.exit,r.changed?.exit,r.stale?.exit,r.absent.exit,r.absent.diagnostics.find(x=>x.includes('core.json'))||'');
}finally{fs.rmSync(tree,{recursive:true,force:true})}
