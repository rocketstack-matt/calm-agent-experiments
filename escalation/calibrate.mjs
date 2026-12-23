import fs from 'node:fs';
import {join} from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {sha} from './plan.mjs';
const lab=import.meta.dirname,id=process.argv[2],cwd=join(process.env.CANVAS_RUNS,'pre-'+id);
const file=f=>join(lab,f),dir=join(cwd,'sandbox');
const tools=['calm.mjs','clock.mjs','destination.mjs','plan.mjs','notation.mjs','relationships.mjs','release.mjs','preview.mjs','preview.sh','open.cjs','lock.mjs','endpoints.mjs','bridge.ts','panel.tsx','control.json'];
if(!fs.existsSync(cwd)){
 execFileSync('bash',[file('seed.sh'),'pre-'+id]);
 execFileSync('git',['apply','--index','--whitespace=nowarn',file('start/'+id+'-extract.patch')],{cwd});
 fs.symlinkSync(process.env.JAVA_HOME,join(dir,'jdk'));
}
const verify=()=>{
 const hash=sha(execFileSync('git',['diff','--binary','--full-index','--cached','HEAD'],{cwd,maxBuffer:32e6}));
 assert.equal(hash,sha(fs.readFileSync(file('start/'+id+'-extract.patch'))));
 execFileSync('git',['diff','--quiet'],{cwd});
};
verify();fs.rmSync(join(cwd,'calm-diagram/dist'),{recursive:true,force:true});
const build=spawnSync('npm',['run','build','-w','calm-diagram'],{cwd,encoding:'utf8',timeout:150000,maxBuffer:16e6});
for(const f of tools)fs.copyFileSync(file(f),join(dir,f));
for(const f of fs.readdirSync(file('inputs')))fs.copyFileSync(file('inputs/'+f),join(dir,f));
const p=spawnSync('node',['sandbox/calm.mjs','intent','check','--json'],{cwd,encoding:'utf8',timeout:400000,maxBuffer:16e6});
assert(p.stdout.startsWith('{'),p.stderr.slice(-800));const data=JSON.parse(p.stdout);verify();
const incoming={...data,build:{exit:build.status,errors:(build.stdout+build.stderr).replaceAll(cwd,'<checkout>').split('\n').filter(l=>l.includes('error TS')).slice(0,6)}};
fs.writeFileSync(file(`calibration/${id}.json`),JSON.stringify(incoming,null,2)+'\n',{flag:'wx'});
console.log(id,data.status,build.status,Object.entries(data.evidence).filter(([,v])=>v.ok!==true).map(([k,v])=>k+': '+v.detail.slice(0,170)));
