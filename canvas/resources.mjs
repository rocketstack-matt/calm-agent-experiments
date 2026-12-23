import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

// Supplemental: hold Maven and the parent POM fixed, vary the copied inputs.
const base=resolve(process.env.CANVAS_RUNS||'sandbox/canvas-test'),lab=import.meta.dirname;
const read=path=>fs.readFileSync(path);
const digest=buf=>createHash('sha256').update(buf).digest('hex');
const asset='META-INF/calm-extensions/notations/core.json';
const src='calm-hub/src/main/resources/'+asset;
const expected=digest(read(join(base,'base',src)));
const docker='calm-hub/src/main/docker/Dockerfile.multistage';
const copies=path=>read(path).toString().split('\n').filter(s=>/^COPY (?!-)/.test(s));
const args=['-o','-B','-f','calm-hub/pom.xml','-Pserver-only','org.apache.maven.plugins:maven-resources-plugin:3.4.0:resources'];
const id=process.argv[2],key=id+'-initial',root=join(base,'check-'+key);
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:32e6});
const sha256=digest(git('diff','--binary','--full-index','--cached','HEAD'));
assert.equal(sha256,JSON.parse(read(join(lab,'runs',key+'.json'))).sha256);
const result={id,sha256,asset,expected,args,copies:copies(join(root,docker))};
assert.deepEqual(result.copies,['COPY pom.xml .','COPY src src']);
for(const scope of ['monorepo','hubInputs']){
 const tree=fs.mkdtempSync(join(base,'resource-'));
 try{
  git('checkout-index','--prefix='+tree+'/','pom.xml','calm-hub/pom.xml');
  const sourcePaths=['calm-hub/src',...(scope==='monorepo'?['calm-diagram','calm-hub/mongo']:[])];
  const names=git('ls-files','-z','--',...sourcePaths);
  execFileSync('git',['checkout-index','-z','--prefix='+tree+'/','--stdin'],{cwd:root,input:names});
  const p=spawnSync(resolve('mvnw'),args,{cwd:tree,timeout:90000,encoding:'utf8'});
  assert.equal(p.status,0,(p.stdout+p.stderr).slice(-900));
  const output=join(tree,'calm-hub/target/classes',asset);
  const hash=fs.existsSync(output)?digest(read(output)):null;
  result[scope]={exit:p.status,hash,matches:hash===expected};
 }finally{fs.rmSync(tree,{recursive:true,force:true})}
}
fs.mkdirSync(join(lab,'resources'),{recursive:true});
fs.writeFileSync(join(lab,'resources',id+'.json'),JSON.stringify(result,null,2)+'\n');
console.log(id,result.monorepo.matches,result.hubInputs.matches);
