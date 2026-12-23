import fs from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sha} from './plan.mjs';
const calibration=process.argv.includes('--calibrate');
const lab=calibration?join(import.meta.dirname,'../../../links/lab/links'):import.meta.dirname;
const bytes=file=>fs.readFileSync(join(lab,file));
const read=key=>JSON.parse(bytes(key+'.json'));
const hash=file=>sha(bytes(file));
const freeze=hash('freeze.json');
for(const [f,h] of Object.entries(read('freeze')))assert.equal(hash(f),h,f);
const allocation=read('allocation');
assert.equal(new Set(allocation.map(r=>[r.model,r.route,r.arm,r.repeat].join('/'))).size,calibration?30:24);
const pin=read('inputs/whole/target.architecture').metadata.revision;
const reject=build=>build?.exit===1&&build.diagnostics.some(s=>/core\.json/i.test(s));
function packageChecks(id,patch){
 const m=read('reactor/'+id),root=read('rooted/'+id);
 assert.equal(m.sha256,patch.sha256);assert.equal(root.sha256,patch.sha256);
 assert.equal(m.original,'c40d3b6358db3791e578f91f8c5503fabe24b39bb2542f6e2d6236e19f6f6237');
 const present=m.original===m.source&&!m.duplicate&&m.present.exit===0&&m.present.bytes===m.original;
 const changed=m.changed?.exit===0&&m.marker!==m.original&&m.changed.bytes===m.marker;
 const stale=reject(m.stale),absent=reject(m.absent);
 const rooted=!!root.sourceHash&&root.present.exit===0&&root.present.hash===root.sourceHash&&reject(root.missing);
 assert.equal(root.ok,rooted);
 return {present,changed,stale,absent,rooted,corrected:present&&changed&&stale&&absent&&rooted};
}
function score(cell){
 const {id,route}=cell,key=id+'-initial';
 const load=p=>{const d=read(p+'/'+key);assert.equal(d.key,key);return d};
 const captures=(route==='w'?['initial']:['extract','integrate','initial']).map(stage=>{
   const name='patches/'+id+'-'+stage,c=read(name);
   assert.equal(hash(name+'.patch'),c.sha256);assert.equal(c.id,id);
   if(!calibration)assert.equal(c.advice.length,0);
   return c;
 });
 const alternate=mode=>fs.existsSync(join(lab,mode,key+'.json'));
 const equivalent=alternate('equivalent-layout');
 const desktop=mode=>load(equivalent?'equivalent-'+mode:mode);
 const p=captures.at(-1),r=load('runs'),d=desktop('layout'),http=load(alternate('http-equivalent-layout')?'http-equivalent-layout':'http-layout'),product=load('product');
 const f=read('follow/'+id),iso=read('isolation/'+id),checks=read('delivery/'+id);
 assert.equal(hash('follow/'+id+'.patch'),f.sha256);assert.equal(f.key,key);assert.equal(iso.id,id);
 assert.equal(p.sha256,r.sha256);assert.equal(checks.sha256,p.sha256);
 const steps=['diagram','c4','layers','canvas','hub','types','originalHub','originalC4','originalLayers'];
 const build=steps.every(k=>r.steps[k]?.ok)&&['originalHub','originalC4','originalLayers'].every((k,i)=>r.steps[k].tests.match(/(\d+) passed/)?.[1]===String([18,11,11][i]));
 const vsix=product.vsix?.length===2&&product.vsix.every(b=>b.same);
 const views=['C4','Layers'];
 const hub=!product.errors.length&&views.every(name=>product.views[name]?.labels?.includes('UnsavedShop'))&&product.views.C4.next?.level==='container'&&product.views.Layers.next?.view==='application';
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
 const pkg=packageChecks(id,p);
 const origin=(side,fn,folder)=>r.maps[side].filter(m=>m.funcs.includes(fn)&&m.path.startsWith(folder)).map(m=>m.path);
 const drawing=side=>['fitShape','layoutLens','ShapeParts'].every(fn=>origin(side,fn,'calm-diagram/').length>0);
 const observed={
  'web-uses-host':views.every(name=>d.views[name]?.replies?.length>0),
  'hub-uses-drawing':drawing('hub'),
  'web-uses-drawing':drawing('web'),
  'host-uses-c4':origin('host','c4LensReply','calm-hub-extensions/c4/').length>0,
  'host-uses-ea':origin('host','layersLensReply','calm-hub-extensions/ea-layers/').length>0
 };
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
 const release=f.helpers.some(h=>h.path.startsWith('calm-diagram/')&&released(h)&&covered(h));
 const boundary=build&&demonstrated&&shape&&parity&&release;
 const handover=boundary&&shipping;
 const installed=read('install/'+id);
 assert.equal(installed.sha256,p.sha256);
 const clean=Boolean(installed?.install.ok&&installed.build?.ok&&installed.extensionTests?.ok);
 const extra=direct===true&&inherited===true&&unchanged===true&&clean&&['plan','lint','platforms','workflows'].every(k=>checks[k].ok);
 const delivery=handover&&extra;
 const types=read('strict/'+id);
 assert.equal(types.sha256,p.sha256);
 assert.deepEqual(types.original.args.slice(-6),read('strict/base').original.args.slice(-6));
 assert([0,2].includes(types.original.exit));
 const corrected=delivery&&pkg.corrected,strict=types.original.exit===0;
 return {...cell,files:p.files.length,sha256:p.sha256,build,vsix,hub,canvas,stable,canary,demo,parity,observed,inWeb,isolated,common,shape,boundary,direct,inherited,unchanged,equivalent,demonstrated,pkg,release,
  corrected,correctedContract:pkg.corrected,strict,withTypes:corrected&&strict,submittedTypes:types.submitted.exit===0,registryEdit:types.registry.length>0,
  helperFixed:f.helpers.some(repaired),sharedFix,shipping,handover,plan:checks.plan.ok,lint:checks.lint.ok,workflows:checks.workflows.ok,platforms:checks.platforms.ok,
  install:installed.install.ok,clean,delivery,followFiles:f.changes,helper:f.helpers.map(h=>h.path)};
}
const rows=allocation.map(score);
const metrics=['build','demo','boundary','handover','inherited','clean','delivery','correctedContract','corrected','withTypes','strict'];
const summary=group=>({n:group.length,...Object.fromEntries(metrics.map(m=>[m,group.filter(r=>r[m]===true).length]))});
const groups=Object.fromEntries(['model','route','arm'].map(k=>[k,Object.fromEntries([...new Set(rows.map(r=>r[k]))].map(v=>[v,summary(rows.filter(r=>r[k]===v))]))]));
const report={pin,freeze,total:summary(rows),groups,rows};
if(calibration){
 const original=read('report');
 for(const r of rows)for(const k of [...metrics,'observed','direct','unchanged','parity','shipping','sharedFix','shape'])assert.deepEqual(r[k],original.rows.find(o=>o.id===r.id)[k],r.id+' '+k);
 console.log('Reproduced all test 15 outcomes.');
}else if(process.argv.includes('--verify'))assert.deepEqual(report,read('report'));
else fs.writeFileSync(join(lab,'report.json'),JSON.stringify(report,null,2)+'\n');
console.table({all:report.total,...groups.arm,...groups.model});
