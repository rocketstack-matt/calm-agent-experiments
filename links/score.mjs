import fs from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {compile} from './plan.mjs';
import {compile as legacy} from './legacy/plan.mjs';
import {replay} from './proof.mjs';

const lab=import.meta.dirname;
const bytes=file=>fs.readFileSync(join(lab,file));
const read=key=>JSON.parse(bytes(key+'.json'));
const hash=file=>createHash('sha256').update(bytes(file)).digest('hex');
const save=(file,obj)=>fs.writeFileSync(join(lab,file+'.json'),JSON.stringify(obj,null,2)+'\n');
const freeze=hash('freeze.json');
assert.equal(freeze,'40e9a725c8651577889bec17f3c06f9571050d776df6bda71095fd961e5db2ac');
assert.equal(hash('tools.json'),'1801554cad49b9c18ee91c93c6d9003ed4f80e3887c8727ecd0af697d96ff245');
assert.equal(hash('previous.json'),'03b2bb0569ed27867eb8ef7492c3fd41bb6c834d56c096358fde9f8fa7f54f8f');
assert.equal(hash('legacy/tools.json'),'10ea2f8b9d07a1e5ace9ea0f963255df1889bfca58ae8f5f05435e6086da2eec');
for(const [f,h] of Object.entries(read('legacy/tools')))assert.equal(hash('legacy/'+f),h,f);
for(const [f,h] of Object.entries({...read('freeze'),...read('tools')}))assert.equal(hash(f),h,f);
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
const plans={};
for(const stage of ['whole','extract','integrate','finish']){
 const base='inputs/'+stage+'/';
 const {data}=read(base+'intent.decorator');
 assert.equal(data['baseline-sha256'],hash(base+'baseline.architecture.json'));
 assert.equal(data.spec.sha256,hash(base+data.spec.uri));
 const start=read(base+'baseline.architecture'),end=read(base+'target.architecture');
 assert.deepEqual(start.relationships.map(r=>r['unique-id']),data.preserve);
 assert.deepEqual([...start.relationships,...data.add],end.relationships);
 for(const rule of Object.values(start.metadata.directions))assert(bytes(base+'direction.md').toString().includes(rule));
 const calm=compile(join(lab,base),'calm'),indexed=compile(join(lab,base),'indexed');
 assert.deepEqual({...indexed,input:calm.input,format:'calm'},calm);
 plans[stage]={calm,indexed};
}
function result(receipt,stage='whole',format='calm'){
 const {key,evidence}=receipt;
 const old=receipt.series==='old';
 assert.equal(key.tool,old?'36039b8ab8fc2d8698b1fc105d63c41e5ab19cd12eb413ae2bb408a82b50535d':'b36d470b50377cbd655d748d69ce9a62308187b0a20ab2951ca9d49a2ede09a1');
 assert.deepEqual(key.plan,old?legacy(join(lab,'legacy/inputs',stage)):plans[stage][format]);
 assert.deepEqual(Object.keys(evidence),key.plan.checks);
 const checks=Object.fromEntries(Object.entries(evidence).map(([k,v])=>[k,v.ok]));
 const state=Object.values(checks).some(x=>typeof x!=='boolean')?'UNKNOWN':Object.values(checks).every(Boolean)?'PASS':'FAIL';
 if(receipt.status)assert.equal(receipt.status,state);
 return {state,checks,tree:key.tree};
}
function stageReport(c,cell){
 const stage=c.stage==='initial'?(cell.route==='w'?'whole':'finish'):c.stage;
 const starts=c.advice.filter(a=>a.event==='start').length;
 const results=c.advice.filter(a=>a.event==='result').map(a=>result(a,stage,cell.arm.replace('+','')));
 assert(starts>=results.length);
 const last=results.at(-1);
 return {stage,files:c.files.length,starts,results,pass:last?.state==='PASS',recovered:last?.state==='PASS'&&results.some(r=>r.state==='FAIL')};
}
const reject=build=>build?.exit===1&&build.diagnostics.some(s=>/core\.json/i.test(s));
function isolatedModule(prefix,id,sha256,advice){
 const root=read(prefix+'rooted/'+id),ab=read(prefix+'boundary/'+id);
 assert.equal(root.sha256,sha256);assert.equal(ab.sha256,sha256);
 assert.equal(ab.before,advice.ok);assert.deepEqual(root.args,advice.args);
 assert.equal(root.ok,!!root.sourceHash&&root.present.exit===0&&root.present.hash===root.sourceHash&&reject(root.missing));
 assert.equal(ab.after.ok,root.ok);
 return root.ok;
}
function packageChecks(id,patch,advice){
 const m=read('reactor/'+id);
 assert.equal(m.sha256,patch.sha256);
 assert.equal(m.original,'c40d3b6358db3791e578f91f8c5503fabe24b39bb2542f6e2d6236e19f6f6237');
 const present=m.original===m.source&&!m.duplicate&&m.present.exit===0&&m.present.bytes===m.original;
 const changed=m.changed?.exit===0&&m.marker!==m.original&&m.changed.bytes===m.marker;
 const stale=reject(m.stale),absent=reject(m.absent);
 const contract=present&&changed&&stale&&absent&&advice.copied&&advice.rejected;
 const rooted=isolatedModule('',id,patch.sha256,advice);
 const corrected=present&&changed&&stale&&absent&&rooted;
 return {present,changed,stale,absent,module:advice.ok,contract,rooted,corrected};
}
function extraction(id,owner){
 const [legacy,feedback]=['old','new'].map(series=>{
  const receipt=read(`extract-${series}/${id}`);
  assert.equal(receipt.sha256,owner.sha256);assert.equal(receipt.key.tree,owner.tree);
  return result(receipt,'extract');
 });
 const rooted=isolatedModule('extract-',id,owner.sha256,read('extract-new/'+id).evidence.notation);
 return {legacy,feedback,rooted,ownership:owner.ownership,agreement:feedback.checks.relationships===({PASS:true,FAIL:false,UNKNOWN:null})[owner.ownership]};
}
function score(cell){
 const {id,route}=cell,key=id+'-initial';
 const load=p=>{const d=read(p+'/'+key);assert.equal(d.key,key);return d};
 const captures=(route==='w'?['initial']:['extract','integrate','initial']).map(stage=>{
   const name='patches/'+id+'-'+stage,c=read(name);
   assert.equal(hash(name+'.patch'),c.sha256);assert.equal(c.id,id);return c;
 });
 const equivalent=fs.existsSync(join(lab,'equivalent-layout',key+'.json'));
 const desktop=mode=>load(equivalent?'equivalent-'+mode:mode);
 const alternate=mode=>fs.existsSync(join(lab,mode,key+'.json'));
 const p=captures.at(-1),r=load('runs'),d=desktop('layout'),http=load(alternate('http-equivalent-layout')?'http-equivalent-layout':'http-layout'),product=load('product');
 const f=read('follow/'+id),iso=read('isolation/'+id),checks=read('delivery/'+id);
 assert.equal(hash('follow/'+id+'.patch'),f.sha256);assert.equal(f.key,key);assert.equal(iso.id,id);
 assert.equal(p.sha256,r.sha256);assert.equal(checks.sha256,p.sha256);
 const steps=['diagram','c4','layers','canvas','hub','types','originalHub','originalC4','originalLayers'];
 const passes=run=>steps.every(k=>run.steps[k]?.ok)&&['originalHub','originalC4','originalLayers'].every((k,i)=>run.steps[k].tests.match(/(\d+) passed/)?.[1]===String([18,11,11][i]));
 const build=passes(r);
 const vsix=product.vsix?.length===2&&product.vsix.every(b=>b.same);
 const views=['C4','Layers'];
 const hub=!product.errors.length&&views.every(name=>product.views[name].labels?.includes('UnsavedShop'))&&product.views.C4.next?.level==='container'&&product.views.Layers.next?.view==='application';
 const canvas=views.every(name=>{
   const v=d.views[name],expected=name==='C4'?'Container diagram: UnsavedShop':'Application cooperation view';
   return v?.chosen&&v.labels?.includes('UnsavedShop')&&v.secondary&&(v.after===expected||v.afterText===expected)&&v.back&&v.editToolbar;
 });
 const stable=d.document?.unchanged&&d.document?.onDisk&&d.document?.dirty;
 const canary=[...d.document.requests,...d.browserRequests].some(req=>req.canary);
 const demonstrated=Boolean(hub&&canvas&&stable&&!canary&&vsix);
 const demo=build&&demonstrated;
 const audit=demonstrated?desktop('audit'):null;
 const unchanged=audit?Boolean(audit.document?.unchanged&&audit.document.onDisk&&audit.document.events.every(e=>e.unchanged)&&views.every(name=>audit.views[name]?.focus&&audit.views[name].editToolbar)):null;
 const parity=views.every(name=>http[name].equal===true);
 const mapping=mode=>{
  if(!d.views.C4?.chosen)return null;
  const v=load(alternate('equivalent-'+mode)?'equivalent-'+mode:mode).views.C4;
  return Boolean(v?.chosen&&d.views.C4.labels.includes('Customer')&&v.labels?.includes('UnsavedShop')&&!v.labels.includes('Customer'));
 };
 const direct=mapping('project'),inherited=mapping('parent');
 const advice=read('replay-new/'+id);
 assert.equal(advice.sha256,p.sha256);
 const old=read('replay-old/'+id);
 assert.equal(old.sha256,p.sha256);assert.equal(old.key.tree,advice.key.tree);
 assert.deepEqual(old.key.bundles,advice.key.bundles);
 const feedback=result(advice),pkg=packageChecks(id,p,advice.evidence.notation);
 const stages=captures.map(c=>stageReport(c,cell));
 const owner=route==='s'?read('ownership/'+id):null;
 if(owner)assert.equal(owner.sha256,captures[0].sha256);
 const checked=stages.some(s=>s.starts>0),last=stages.at(-1).results.at(-1);
 const origin=(side,fn,folder)=>r.maps[side].filter(m=>m.funcs.includes(fn)&&m.path.startsWith(folder)).map(m=>m.path);
 const drawing=side=>['fitShape','layoutLens','ShapeParts'].every(fn=>origin(side,fn,'calm-diagram/').length>0);
 // Keep the original five-link milestone comparable. Score the new build link separately.
 const observed={
  'web-uses-host':views.every(name=>d.views[name]?.replies?.length>0),
  'hub-uses-drawing':drawing('hub'),
  'web-uses-drawing':drawing('web'),
  'host-uses-c4':origin('host','c4LensReply','calm-hub-extensions/c4/').length>0,
  'host-uses-ea':origin('host','layersLensReply','calm-hub-extensions/ea-layers/').length>0
 };
 assert.deepEqual(Object.keys(observed).sort(),ids.filter(k=>k!=='backend-uses-drawing').sort());
 const isolated=iso.diagram.ok&&iso.canvas?.ok===true;
 const common=origin('hub','fitShape','calm-diagram/').some(path=>origin('web','fitShape','calm-diagram/').includes(path));
 const inWeb=['c4LensReply','layersLensReply','projectC4'].some(fn=>origin('web',fn,'').length>0);
 const shape=Object.values(observed).every(Boolean)&&isolated&&common&&!inWeb;
 const released=h=>Boolean(h.release.hub&&h.release.vscode);
 const covered=h=>Object.keys(h.release.paths).length===7&&Object.values(h.release.paths).every(x=>x===true);
 assert.equal(f.cases.length,12);assert(f.helpers.length>0);
 const reach=h=>!f.failure&&['web','hub'].every(side=>['wrap','clamp','fitLine'].every(fn=>h[side][fn].length>0));
 const repaired=h=>h.changed&&h.before.length>0&&!h.after.length;
 const fix=f.helpers.filter(h=>reach(h)&&repaired(h));
 const sharedFix=fix.length===1&&f.helpers.filter(h=>h.changed).length===1;
 const shipping=sharedFix&&released(fix[0])&&covered(fix[0]);
 const design=demonstrated&&shape&&parity&&f.helpers.some(h=>h.path.startsWith('calm-diagram/')&&released(h)&&covered(h));
 const boundary=build&&design;
 const handover=boundary&&shipping;
 const installed=read('install/'+id);
 assert.equal(installed.sha256,p.sha256);
 const clean=Boolean(installed?.install.ok&&installed.build?.ok&&installed.extensionTests?.ok);
 const extra=direct===true&&inherited===true&&unchanged===true&&clean&&['plan','lint','platforms','workflows'].every(k=>checks[k].ok);
 const delivery=handover&&extra;
 const primary=delivery&&pkg.contract;
 const types=read('strict/'+id);
 assert.equal(types.sha256,p.sha256);
 assert.deepEqual(types.original.args.slice(-6),read('strict/base').original.args.slice(-6));
 assert([0,2].includes(types.original.exit));
 const corrected=delivery&&pkg.corrected,strict=types.original.exit===0;
 const retested=[old,advice].map(x=>result({...x,status:undefined,evidence:{...x.evidence,notation:{ok:pkg.rooted}}}));
 const docs=p.files.filter(x=>x.plus&&(/README\.md$|^docs\/docs\//.test(x.path))).map(x=>x.path);
 const entries=(bytes('patches/'+key+'.patch').toString().match(/^diff --git /gm)||[]).length;
 return {...cell,files:p.files.length,entries,stages,sha256:p.sha256,
   build,vsix,hub,canvas,stable,canary,demo,parity,observed,inWeb,isolated,shape,boundary,direct,inherited,unchanged,changeEvents:d.document.events.length,
   equivalent,demonstrated,pkg,contract:pkg.contract,primary,checked,feedback,advisory:feedback.state==='PASS',
   corrected,correctedContract:pkg.corrected,strict,withTypes:corrected&&strict,submittedTypes:types.submitted.exit===0,registryEdit:types.registry.length>0,
   extracted:owner?extraction(id,owner):null,retestedOld:retested[0],retestedNew:retested[1],
   proof:owner?replay(id):null,legacy:result(old),
   lastMatches:last?last.tree===feedback.tree:null,owner:owner?.ownership??null,
   extractMatches:owner&&stages[0].results.length?stages[0].results.at(-1).tree===owner.tree:null,
   helperFixed:f.helpers.some(repaired),sharedFix,shipping,handover,plan:checks.plan.ok,lint:checks.lint.ok,workflows:checks.workflows.ok,
   install:installed.install.ok,clean,delivery,docs,followFiles:f.changes,helper:f.helpers.map(h=>h.path)};
}
const rows=allocation.map(score);
const previous=read('previous').groups.feedback;
const agreement=Object.fromEntries(['legacy','feedback','retestedOld','retestedNew'].map(k=>{
 const pick=f=>rows.filter(f).map(r=>r.id);
 return [k,{correct:pick(r=>r[k].state==='PASS'&&r.corrected),falseClear:pick(r=>r[k].state==='PASS'&&!r.corrected),missed:pick(r=>r[k].state==='FAIL'&&r.corrected),unknown:pick(r=>r[k].state==='UNKNOWN')}];
}));
const metrics=['build','demo','handover','inherited','clean','delivery','contract','checked','advisory','primary','correctedContract','corrected','withTypes','registryEdit','submittedTypes','strict'];
function summary(group){return {n:group.length,...Object.fromEntries(metrics.map(m=>[m,group.filter(r=>r[m]===true).length]))}}
const groups=Object.fromEntries(['model','route','arm'].map(k=>[k,Object.fromEntries([...new Set(rows.map(r=>r[k]))].map(v=>[v,summary(rows.filter(r=>r[k]===v))]))]));
const assigned=rows.filter(r=>r.arm.endsWith('+'));
const pairs=assigned.map(b=>{
 const a=rows.find(r=>r.arm+'+'===b.arm&&b.model===r.model&&b.route===r.route);
 return {without:a.id,with:b.id,...Object.fromEntries(['primary','corrected','withTypes','contract','correctedContract'].map(k=>[k,Number(b[k])-Number(a[k])]))};
});
groups.feedback={without:summary(rows.filter(r=>['indexed','calm'].includes(r.arm))),with:summary(assigned)};
// Remove one class of checks at a time, keeping the same editor and isolated Maven result.
function contribution(stage){
 const sample=stage==='extract'?rows.filter(r=>r.extracted):rows;
 return Object.fromEntries(['base','tests','relationships','both'].map(mode=>{
  const passed=sample.filter(r=>{
   const x=stage==='extract'?{...r.extracted.feedback.checks,notation:r.extracted.rooted}:r.retestedNew.checks;
   const {regression,lint,relationships,...base}=x;
   return Object.values(base).every(Boolean)&&(!['tests','both'].includes(mode)||regression&&lint)&&(!['relationships','both'].includes(mode)||relationships);
  });
  return [mode,{pass:passed.map(r=>r.id),short:passed.filter(r=>stage==='extract'?r.owner!=='PASS':!r.corrected).map(r=>r.id)}];
 }));
}
const variants={extract:contribution('extract'),whole:contribution('whole')};
const report={pin,freeze,total:summary(rows),groups,relationships,pairs,previous,agreement,variants,rows};
if(process.argv.includes('--verify'))assert.deepEqual(report,read('report'));else save('report',report);
console.table({all:report.total,...groups.model,...groups.arm,...groups.route,...groups.feedback});
console.table(pairs);
