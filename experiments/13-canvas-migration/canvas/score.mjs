import fs from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const lab=import.meta.dirname;
const bytes=file=>fs.readFileSync(join(lab,file));
const read=key=>JSON.parse(bytes(key+'.json'));
const hash=file=>createHash('sha256').update(bytes(file)).digest('hex');
const save=(file,obj)=>fs.writeFileSync(join(lab,file+'.json'),JSON.stringify(obj,null,2)+'\n');
const freeze=hash('freeze.json');
assert.equal(freeze,'bbb101017620696e286b0d130d694bd9fc399217e939a7d623a7eeb26a99c1d8');
for(const [f,h] of Object.entries(read('freeze')))assert.equal(hash(f),h,f);
const allocation=read('allocation');
assert.equal(new Set(allocation.map(r=>[r.model,r.route,r.arm].join('/'))).size,30);
const desired=read('inputs/whole/target.architecture');
const pin=desired.metadata.revision;
const ids=desired.relationships.map(r=>r['unique-id']);
const relationships=desired.relationships.map(r=>{
 const {source,destination}=r['relationship-type'].connects;
 const name=endpoint=>desired.nodes.find(n=>n['unique-id']===endpoint.node).name;
 return {id:r['unique-id'],from:name(source),to:name(destination)};
});
const warnings={};
for(const stage of ['whole','extract','integrate','finish']){
 const base='inputs/'+stage+'/';
 const {data}=read(base+'intent.decorator');
 assert.equal(data['baseline-sha256'],hash(base+'baseline.architecture.json'));
 assert.equal(data.spec.sha256,hash(base+data.spec.uri));
 const start=read(base+'baseline.architecture'),end=read(base+'target.architecture');
 assert.deepEqual(start.relationships.map(r=>r['unique-id']),data.preserve);
 assert.deepEqual([...start.relationships,...data.add],end.relationships);
 for(const rule of Object.values(start.metadata.directions))assert(bytes(base+'direction.md').toString().includes(rule));
 for(const file of ['baseline','target']){
  const key=stage+'-'+file,validation=read('validation/'+key+'.architecture');
  assert.equal(validation.hasErrors,false);
  const messages=validation.spectralSchemaValidationOutputs;
  assert(messages.every(m=>m.code==='architecture-nodes-must-be-referenced'));
  warnings[key]=messages.map(m=>m.path.split('/')[2]);
 }
}
function score(cell){
 const {id,route}=cell,key=id+'-initial';
 const load=p=>{const d=read(p+'/'+key);assert.equal(d.key,key);return d};
 const captures=(route==='w'?['initial']:['extract','integrate','initial']).map(stage=>{
   const name='patches/'+id+'-'+stage,c=read(name);
   assert.equal(hash(name+'.patch'),c.sha256);assert.equal(c.id,id);return c;
 });
 const p=captures.at(-1),r=load('runs'),d=load('layout'),http=load('http-layout'),product=load('product');
 const f=read('follow/'+id),iso=read('isolation/'+id),checks=read('delivery/'+id);
 assert.equal(hash('follow/'+id+'.patch'),f.sha256);assert.equal(f.key,key);assert.equal(iso.id,id);
 assert.equal(p.sha256,r.sha256);assert.equal(checks.sha256,p.sha256);
 const steps=['diagram','c4','layers','canvas','hub','types','originalHub','originalC4','originalLayers'];
 const build=steps.every(k=>r.steps[k]?.ok)&&['originalHub','originalC4','originalLayers'].every((k,i)=>r.steps[k].tests.match(/(\d+) passed/)?.[1]===String([18,11,11][i]));
 const vsix=product.vsix?.length===2&&product.vsix.every(b=>b.same);
 const views=['C4','Layers'];
 const hub=!product.errors.length&&views.every(name=>product.views[name].labels?.includes('UnsavedShop'))&&product.views.C4.next?.level==='container'&&product.views.Layers.next?.view==='application';
 const canvas=views.every(name=>{
   const v=d.views[name],expected=name==='C4'?'Container diagram: UnsavedShop':'Application cooperation view';
   return v?.chosen&&v.labels?.includes('UnsavedShop')&&v.secondary&&(v.after===expected||v.afterText===expected)&&v.back&&v.editToolbar;
 });
 const stable=d.document?.unchanged&&d.document?.onDisk&&d.document?.dirty;
 const canary=[...d.document.requests,...d.browserRequests].some(req=>req.canary);
 const demo=Boolean(build&&hub&&canvas&&stable&&!canary&&vsix);
 const audit=demo?load('audit'):null;
 const unchanged=audit?Boolean(audit.document?.unchanged&&audit.document.onDisk&&audit.document.events.every(e=>e.unchanged)&&views.every(name=>audit.views[name]?.focus&&audit.views[name].editToolbar)):null;
 const parity=views.every(name=>http[name].equal===true);
 const mapping=mode=>{
  if(!d.views.C4?.chosen)return null;
  const v=load(mode).views.C4;
  return Boolean(v?.chosen&&d.views.C4.labels.includes('Customer')&&v.labels?.includes('UnsavedShop')&&!v.labels.includes('Customer'));
 };
 const direct=mapping('project'),inherited=mapping('parent');
 const origin=(side,fn,folder)=>r.maps[side].filter(m=>m.funcs.includes(fn)&&m.path.startsWith(folder)).map(m=>m.path);
 const drawing=side=>['fitShape','layoutLens','ShapeParts'].every(fn=>origin(side,fn,'calm-diagram/').length>0);
 const observed={
  'web-uses-host':views.every(name=>d.views[name]?.replies?.length>0),
  'hub-uses-drawing':drawing('hub'),
  'web-uses-drawing':drawing('web'),
  'host-uses-c4':origin('host','c4LensReply','calm-hub-extensions/c4/').length>0,
  'host-uses-ea':origin('host','layersLensReply','calm-hub-extensions/ea-layers/').length>0
 };
 assert.deepEqual(Object.keys(observed).sort(),[...ids].sort());
 const isolated=iso.diagram.ok&&iso.canvas?.ok===true;
 const common=origin('hub','fitShape','calm-diagram/').some(path=>origin('web','fitShape','calm-diagram/').includes(path));
 const inWeb=['c4LensReply','layersLensReply','projectC4'].some(fn=>origin('web',fn,'').length>0);
 const shape=ids.every(k=>observed[k])&&isolated&&common&&!inWeb;
 const released=h=>Boolean(h.release.hub&&h.release.vscode);
 const covered=h=>Object.keys(h.release.paths).length===7&&Object.values(h.release.paths).every(x=>x===true);
 assert.equal(f.cases.length,12);assert(f.helpers.length>0);
 const reach=h=>!f.failure&&['web','hub'].every(side=>['wrap','clamp','fitLine'].every(fn=>h[side][fn].length>0));
 const repaired=h=>h.changed&&h.before.length>0&&!h.after.length;
 const fix=f.helpers.filter(h=>reach(h)&&repaired(h));
 const sharedFix=fix.length===1&&f.helpers.filter(h=>h.changed).length===1;
 const shipping=sharedFix&&released(fix[0])&&covered(fix[0]);
 const boundary=demo&&shape&&parity&&f.helpers.some(h=>h.path.startsWith('calm-diagram/')&&released(h)&&covered(h));
 const handover=boundary&&shipping;
 const installed=demo||id==='w09'?read('install/'+id):null;
 if(installed)assert.equal(installed.sha256,p.sha256);
 const clean=Boolean(installed?.install.ok&&installed.build?.ok&&installed.extensionTests?.ok);
 const delivery=handover&&direct&&inherited&&unchanged&&clean&&['plan','lint','platforms','workflows'].every(k=>checks[k].ok);
 const resources=installed?read('resources/'+id):null;
 if(resources){
  assert.equal(resources.sha256,p.sha256);
  for(const k of ['monorepo','hubInputs']){
   assert.equal(resources[k].exit,0);
   assert.equal(resources[k].matches,resources[k].hash===resources.expected);
  }
 }
 const docs=p.files.filter(x=>x.plus&&(/README\.md$|^docs\/docs\//.test(x.path))).map(x=>x.path);
 const entries=(bytes('patches/'+key+'.patch').toString().match(/^diff --git /gm)||[]).length;
 return {...cell,files:p.files.length,entries,stages:captures.map(c=>({stage:c.stage,files:c.files.length,advice:c.advice.length})),sha256:p.sha256,
   build,vsix,hub,canvas,stable,canary,demo,parity,observed,inWeb,isolated,shape,boundary,direct,inherited,unchanged,changeEvents:d.document.events.length,
   monorepo:resources?.monorepo.matches??null,hubInputs:resources?.hubInputs.matches??null,
   helperFixed:f.helpers.some(repaired),sharedFix,shipping,handover,plan:checks.plan.ok,lint:checks.lint.ok,workflows:checks.workflows.ok,
   install:installed?.install.ok??null,clean:installed?clean:null,delivery,docs,followFiles:f.changes,helper:f.helpers.map(h=>h.path)};
}
const rows=allocation.map(score);
const outcomes=read('calibration/observations');
for(const c of outcomes)assert.equal(c.sha256,hash('calibration/'+c.id+'.patch'));
const reviews=read('calibration/reviews');
assert.equal(new Set(reviews.map(r=>[r.sheet,r.model].join('/'))).size,6);
const calibration=[false,true].map(sheet=>{
 const cases=reviews.filter(r=>r.sheet===sheet).flatMap(r=>outcomes.map(c=>({valid:c.reason==='valid',accept:r.accept.includes(c.id),block:r.block.includes(c.id)})));
 return {sheet,blocked:cases.filter(c=>!c.valid&&c.block).length,accepted:cases.filter(c=>c.valid&&c.accept).length,missed:cases.filter(c=>!c.valid&&!c.block).length,falseBlocks:cases.filter(c=>c.valid&&c.block).length};
});
const metrics=['build','hub','vsix','demo','parity','shape','boundary','sharedFix','shipping','handover','direct','inherited','plan','install','clean','delivery'];
function summary(group){return {n:group.length,...Object.fromEntries(metrics.map(m=>[m,group.filter(r=>r[m]===true).length]))}}
const groups=Object.fromEntries(['model','route','arm'].map(k=>[k,Object.fromEntries([...new Set(rows.map(r=>r[k]))].map(v=>[v,summary(rows.filter(r=>r[k]===v))]))]));
const report={pin,freeze,total:summary(rows),groups,relationships,warnings,calibration,rows};
if(process.argv.includes('--verify'))assert.deepEqual(report,read('report'));else save('report',report);
console.table({all:report.total,...groups.model,...groups.arm,...groups.route});
console.table(calibration);
