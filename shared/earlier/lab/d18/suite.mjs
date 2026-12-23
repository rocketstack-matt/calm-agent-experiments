// Run the common sample and the unit tests a pair touched. Isolate the build from both agents.
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {basename,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pin,paths} from './setup.mjs';
import assert from 'node:assert/strict';
const here=fileURLToPath(new URL('.',import.meta.url));
const [root,id]=process.argv.slice(2);
assert(paths.some(x=>x.id===id));
const label=id+'-r2',input=resolve(here,label+'.patch'),out=resolve(here,id+'-suite.json');
const tmp=mkdtempSync(resolve(root,'suite-'));
const git=(...args)=>execFileSync('git',args,{cwd:tmp,encoding:'utf8'}).trimEnd();
try{
  execFileSync('cp',['-a',resolve(root,'template')+'/.',tmp]);
  assert.equal(git('rev-parse','HEAD'),pin);
  assert(!git('status','--porcelain'));
  git('apply','--index','--whitespace=nowarn',input);
  assert.equal(git('diff','--cached','--binary','HEAD'),readFileSync(input,'utf8').trimEnd());
  const extra=git('diff','--cached','--diff-filter=ACMR','--name-only','HEAD','--','calm-hub/src/test/java').split('\n').filter(f=>f.endsWith('.java')).map(f=>basename(f,'.java'));
  const tests=[...new Set(['Test*ToolsShould','TestArchivedItemsShould','TestNitriteVersionDocumentStoreShould','Test*SearchStoreShould','TestWriteStampEndpointsShould',...extra])];
  const args=['-B','-o','-pl','calm-hub','-am','-Pserver-only','-Dquarkus.http.test-port='+(19000+Number(id.slice(1))),'-Dquarkus.http.test-ssl-port=0','-Dsurefire.failIfNoSpecifiedTests=false','-Dtest='+tests.join(','),'test'];
  const res=spawnSync('./mvnw',args,{cwd:tmp,encoding:'utf8',env:{...process.env,JAVA_TOOL_OPTIONS:'-XX:ActiveProcessorCount=2 -Xmx1024m'},maxBuffer:16000000});
  if(res.error)throw res.error;
  const raw=res.stdout+'\n'+res.stderr;
  assert(!res.signal&&res.status!==137&&/BUILD (SUCCESS|FAILURE)/.test(raw)&&!raw.includes('Process Exit Code: 137'),raw.slice(-800));
  const totals=Array.from(raw.matchAll(/Tests run: (\d+), Failures: (\d+), Errors: (\d+), Skipped: (\d+)\s*$/gm),m=>m.slice(1).map(Number)).at(-1);
  const errors=[...new Set(raw.split('\n').filter(s=>s.includes('[ERROR]')).map(s=>s.replaceAll(tmp+'/','').trim()))].slice(0,12);
  const verdict={id,tests,ok:res.status===0,totals:totals??null,errors};
  if(verdict.ok)assert(totals?.[0]>0&&totals[1]===0&&totals[2]===0);
  console.log(id,verdict.ok,totals,errors.slice(0,2));
  if(existsSync(out))assert.deepEqual(JSON.parse(readFileSync(out)).totals,verdict.totals);
  else writeFileSync(out,JSON.stringify(verdict,null,2)+'\n');
}finally{rmSync(tmp,{recursive:true,force:true})}
