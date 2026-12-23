import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {route} from './route.mjs';
import {check,latest,price,score} from './score.mjs';
const load=f=>JSON.parse(readFileSync(join(import.meta.dirname,f+'.json')));
const report=score();
test('preflight keeps decisions with the owner and missing receipts out of automatic repair',()=>{
 const control=load('calibration/clean');assert.equal(route(control),'accept');
 assert.equal(route(control,['invalid note fallback']),'owner');assert.equal(route({}),'inspect');
 const a=load('calibration/a');a.status='UNKNOWN';assert.equal(route(a),'inspect');
});
test('selection is independent of identity, with no access to the repair',()=>{
 for(const k of report.starts){const {evidence,build,status}=load('calibration/'+k);
  assert.equal(route({evidence,build,status}),'ace'.includes(k)?'local':'transfer');
 }
 const one=load('calibration/a');one.evidence.endpoints.links['backend-uses-drawing'].absent=false;
 assert.equal(route(one),'transfer');
});
test('the post hoc count shortcut happens to agree on this sample',()=>{
 assert.deepEqual(report.starts.map(s=>report.sources[s].missing.length),[2,4,2,4,2,3]);
 for(const s of Object.values(report.sources))assert.equal(s.missing.length>=3,s.policy==='transfer');
});
test('a missing endpoint or a late save cannot pass unnoticed',()=>{
 const x=load('gate/t01');delete x.result.evidence.endpoints.links['web-uses-host'].roundTrip;
 assert.throws(()=>check(x.result,x.library.exit));
 const s=load('patches/t04-extract');s.saves.push({ms:600001,eligible:false,hash:'late'});
 assert.equal(latest(s,s.input,600000),87679);s.sha256='late';assert.throws(()=>latest(s,s.input,600000));
});
test('each policy includes its failures, and the successful path requires an independent change',()=>{
 assert.deepEqual(report.totals.RouteSonnet.ids,['t01','t05','t07','t11','t13','t17']);
 assert.deepEqual(report.totals.RouteSol.ids,['t01','t06','t07','t12','t13','t18']);
 assert.deepEqual(report.rows.filter(r=>!r.follow).map(r=>r.id),['t04','t10','t16']);
 assert.equal(report.rows.filter(r=>r.follow?.audit.label&&r.follow.changed).length,15);
 assert.equal(report.totals.Haiku.delivered,3);assert.equal(report.totals.RouteSonnet.delivered,6);
 for(const s of Object.values(report.totals))assert.equal(s.ids.length,6);
});
test('cache hits are a subset of input, maintenance always uses Sol and the windows reconcile',()=>{
 const rates=load('usage').prices.Sol;
 assert.equal(price({input:3000000,cacheRead:2000000,output:1000000},rates),12.2);
 assert.equal(price({input:3000000,cacheRead:2000000,output:1000000},rates,true),25.4);
 assert.throws(()=>price({input:10,cacheRead:11,output:1},rates));
 assert.equal(report.all.requests,669);assert.equal(report.all.output,276624);assert.equal(report.all.input,61602123);
 const primary=report.totals.RouteSonnet;
 assert.equal(primary.requests,29+80+37+32);assert.equal(primary.usd.toFixed(2),'3.18');
 assert.equal(primary.work,97588+92547+91169+397320+400731+340845+63233+78131+44948+44532+54511+45294);
 assert(Math.abs(primary.elapsed-primary.work-primary.checks-report.dispatch.ms)<0.001);
});
