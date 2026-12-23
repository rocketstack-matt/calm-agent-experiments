// Prepare matched copies without modifying any files from the first experiment.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [lab,root,mode]=process.argv.slice(2).map((s,i)=>i===2?s:resolve(s));
assert(['preflight','prepare'].includes(mode));
const field=resolve(lab,'field');
const {parse,render,query}=await import(pathToFileURL(resolve(lab,'hub/design.mjs')));
const {pin}=await import(pathToFileURL(resolve(field,'setup.mjs')));
const read=name=>readFileSync(resolve(field,name),'utf8');
const hash=data=>createHash('sha256').update(data).digest('hex');
const patch='t06-r1.patch';
const first=JSON.parse(read('t06-r1.json'));
assert(first.integration.ok);
const inheritedTests=first.cases.filter(c=>['schema','documents','versions','search','legacy'].includes(c.group));
assert.equal(inheritedTests.length,71);
assert(inheritedTests.every(c=>c.pass));
assert(!read(patch).includes('NextList.java'));

// Use the exact candidate headings for both editions so that only D18 differs.
const full=parse(read('candidate.md'),'guide');
const old=parse(read('r2.md'),'guide');
assert.deepEqual(full,parse(read('candidate.architecture.json'),'calm'));
assert.deepEqual(old,parse(read('r2.architecture.json'),'calm'));
assert.deepEqual({...full,rules:full.rules.slice(0,-1)},old);
assert.equal(full.rules.at(-1).id,'D18');
const books={};
for(const [key,graph] of [['without',old],['with',full]]){
  const guide=render(graph,'guide',3).replace('Hub preview · proposed month','Hub discovery · candidate revision');
  const calm=render(graph,'calm',3);
  assert.deepEqual(parse(guide,'guide'),graph);
  assert.deepEqual(parse(calm,'calm'),graph);
  for(const n of graph.nodes){
    const selected=query(graph,[n.id]);
    assert.equal(selected.includes('D18 rest:'),key==='with'&&n.id==='rest');
  }
  books[key]={guide,calm};
}
assert.equal(books.with.guide,read('candidate.md'));
assert.equal(books.with.calm,read('candidate.architecture.json'));
assert.equal(books.without.guide,read('r2.md').replace('revision 2','candidate revision 3'));
assert.equal(books.without.calm,read('r2.architecture.json').replace('"month": 2','"month": 3'));
const models=['anthropic/claude-haiku-5-5','anthropic/claude-sonnet-5-6','openai/gpt-6.2-sol'];
const cells=[['guide','without'],['calm','with'],['guide','with'],['calm','without']];
const entries=Array.from({length:12},(_,i)=>{
  const model=models[i%3];
  const [format,d18]=cells[(Math.floor(i/3)+i%3)%4];
  const id='t'+String(i+1).padStart(2,'0');
  const brief=read(format==='guide'?'t01-r2.txt':'t04-r2.txt');
  assert.equal(brief.replace('direction.json','direction.md'),read('t01-r2.txt'));
  return {id,model,format,d18,briefHash:hash(brief),directionHash:hash(books[d18][format])};
});
assert.equal(new Set(entries.map(e=>[e.model,e.format,e.d18].join(':'))).size,12);
assert.equal(new Set(entries.map(e=>e.directionHash)).size,4);
const manifest={pin,patch,patchHash:hash(read(patch)),callerHash:hash(read('NextList.java')),probeHash:hash(read('probe.mjs')),entries};
if(mode==='prepare'){
  const data=resolve(root,'lab/d18');
  assert(!existsSync(data));
  mkdirSync(data,{recursive:true});
  mkdirSync(resolve(root,'lab/hub'),{recursive:true});
  cpSync(resolve(lab,'hub/design.mjs'),resolve(root,'lab/hub/design.mjs'));
  for(const name of ['setup.mjs','score.mjs','suite.mjs','next-list.mjs','NextList.java','probe.mjs'])cpSync(resolve(field,name),resolve(data,name));
  for(const [version,book] of Object.entries(books)){
    writeFileSync(resolve(data,version+'.md'),book.guide);
    writeFileSync(resolve(data,version+'.architecture.json'),book.calm);
  }
  for(const [i,{id,format,d18}] of entries.entries()){
    const dir=resolve(root,id.replace('t','s'));
    assert(!existsSync(dir));
    cpSync(resolve(root,'template'),dir,{recursive:true});
    const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8'});
    assert.equal(git('rev-parse','HEAD').trim(),pin);
    assert.equal(git('status','--porcelain'),'');
    git('update-index','--refresh');
    git('apply','--index','--whitespace=nowarn',resolve(field,patch));
    assert.equal(git('diff','--cached','--binary','HEAD'),read(patch));
    const sandbox=resolve(dir,'sandbox');
    mkdirSync(sandbox,{recursive:true});
    const brief=read(format==='guide'?'t01-r2.txt':'t04-r2.txt');
    const filename=format==='guide'?'direction.md':'direction.json';
    writeFileSync(resolve(sandbox,'brief.md'),brief);
    writeFileSync(resolve(data,id+'-r2.txt'),brief);
    writeFileSync(resolve(sandbox,filename),books[d18][format]);
    writeFileSync(resolve(sandbox,'test.sh'),`set -eu
exec 9>../maven-${i%5}.lock
flock 9
export JAVA_HOME=\${FIELD_JDK:-$(realpath ../../infer/jdk)}
export PATH="$JAVA_HOME/bin:$PATH" JAVA_TOOL_OPTIONS='-XX:ActiveProcessorCount=2 -Xmx1024m'
rc=0
./mvnw -o -B -pl calm-hub -am -Pserver-only -Dquarkus.http.test-port=${18401+i} -Dquarkus.http.test-ssl-port=0 -Dsurefire.failIfNoSpecifiedTests=false "-Dtest=\${1:-Test*ToolsShould,TestArchivedItemsShould,TestNitriteVersionDocumentStoreShould,Test*SearchStoreShould,TestWriteStampEndpointsShould}" test >sandbox/tests.log 2>&1 || rc=$?
grep -E 'ERROR|Tests run:|BUILD ' sandbox/tests.log | tail -45 || tail -12 sandbox/tests.log
exit "$rc"
`);
    execFileSync('bash',['-n','sandbox/test.sh'],{cwd:dir});
    assert.deepEqual(readdirSync(sandbox).sort(),['brief.md',filename,'test.sh']);
  }
  writeFileSync(resolve(data,'allocation.json'),JSON.stringify(manifest,null,2)+'\n');
}
console.log(JSON.stringify(manifest,null,2));
