import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {compile,fingerprint,sha} from './plan.mjs';
import {assess,replay} from './proof.mjs';

const lab=import.meta.dirname;
const changes={
 'unknown check':d=>d.verify.expect.checks.push('exec'),
 'removed check':d=>d.verify.expect.checks.pop(),
 'missing connection':d=>d.add.splice(1,1),
 'wrong endpoint':d=>d.add[0]['relationship-type'].connects.source.node='web',
 'added prerequisite':d=>d.requires.push('owner-approval'),
 'stale baseline':d=>d['baseline-sha256']='0'.repeat(64),
 'wrong step':d=>d.spec.clauses[1]='#/finish',
 'unrecognised command':d=>d.verify.given.build.source='$(echo unsafe)'
};
for(const stage of ['whole','extract','integrate','finish'])test(stage+' produces the same plan in both formats',()=>{
 const plan=format=>{const {input,format:f,...rest}=compile(join(lab,'inputs',stage),format);return rest};
 assert.deepEqual(plan('calm'),plan('indexed'));
});
test('local status checks freshness, completeness and explicit failures',t=>{
 const cwd=fs.mkdtempSync(join(resolve(process.env.CANVAS_RUNS||lab),'contract-'));
 t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
 execFileSync('git',['init','-q'],{cwd});
 const dir=join(cwd,'sandbox'),write=(f,s)=>fs.writeFileSync(join(dir,f),typeof s==='string'?s:JSON.stringify(s));
 fs.cpSync(join(lab,'inputs/whole'),dir,{recursive:true});
 const tools=['calm.mjs','plan.mjs','notation.mjs','release.mjs','preview.mjs','preview.sh','open.cjs'];
 for(const f of tools)fs.copyFileSync(join(lab,f),join(dir,f));
 fs.writeFileSync(join(cwd,'.gitignore'),'/sandbox/\n');
 const cmd=(what,exit)=>{
  const p=spawnSync(process.execPath,['sandbox/calm.mjs','intent',what,'--json'],{cwd,encoding:'utf8'});
  assert.equal(p.status,exit,`${what} ${p.stderr} ${p.stdout}`);return p;
 };
 const plan=JSON.parse(cmd('plan',0).stdout);
 const receipt={key:{plan,tool:sha(tools.map(f=>fs.readFileSync(join(dir,f),'utf8')).join('\0')),tree:fingerprint(cwd),bundles:[null,null]},evidence:Object.fromEntries(plan.checks.map(k=>[k,{ok:true}]))};
 cmd('status',2);
 write('intent-result.json',receipt);cmd('status',0);
 receipt.evidence.release.ok=false;cmdResult(1);
 delete receipt.evidence.editor;cmdResult(2);
 function cmdResult(code){write('intent-result.json',receipt);cmd('status',code)}
 receipt.evidence.editor={ok:true};receipt.evidence.release.ok=true;
 cmdResult(0);
 fs.writeFileSync(join(cwd,'new-source.ts'),'changed');
 assert.match(cmd('status',2).stderr,/Stale/);
 fs.unlinkSync(join(cwd,'new-source.ts'));
 const dist=join(cwd,'calm-plugins/vscode/dist');fs.mkdirSync(dist,{recursive:true});
 fs.appendFileSync(join(cwd,'.gitignore'),'/calm-plugins/\n');
 receipt.key.tree=fingerprint(cwd);cmdResult(0);
 fs.writeFileSync(join(dist,'extension.js'),'new build');
 assert.match(cmd('status',2).stderr,/Stale/);
 const path=join(dir,'intent.decorator.json'),intent=fs.readFileSync(path,'utf8');
 for(const [name,edit] of Object.entries(changes)){
  const obj=JSON.parse(intent);edit(obj.data);write('intent.decorator.json',obj);
  assert.match(cmd('plan',2).stderr,/UNKNOWN/,name);
 }
 write('intent.decorator.json',intent);fs.appendFileSync(join(dir,'spec.json'),' ');
 assert.match(cmd('plan',2).stderr,/Changed specification/);
});
test('the two links need separate evidence on the same code',()=>{
 const read=f=>JSON.parse(fs.readFileSync(join(lab,f+'.json')));
 const plan=compile(join(lab,'inputs/extract'),'calm');
 const receipt=read('patches/s03-extract').advice.at(-1),owner=read('ownership/s03');
 assert.equal(assess(plan,receipt,owner).status,'PASS');
 assert.throws(()=>assess(plan,receipt,read('ownership/s15')),/different tree/);
 assert.throws(()=>assess(compile(join(lab,'inputs/whole')),receipt,owner),/another step/);
 const absent=structuredClone(owner);absent.origins.fitShape=[];
 assert.equal(assess(plan,receipt,absent).status,'UNKNOWN');
 const silent=structuredClone(receipt);silent.evidence.notation.missing.exit=0;
 assert.deepEqual(assess(plan,silent,owner).additions,{'hub-uses-drawing':'PASS','backend-uses-drawing':'FAIL'});
 for(const id of ['s14','s15'])assert.deepEqual(replay(id).additions,{'hub-uses-drawing':'FAIL','backend-uses-drawing':'PASS'});
 assert.equal(replay('s11').status,'UNKNOWN');
});
