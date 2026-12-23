import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const root = import.meta.dirname;
const read = path=>readFileSync(join(root,path),'utf8');
const json = path=>JSON.parse(read(path));
const digest = path=>createHash('sha256').update(readFileSync(join(root,path))).digest('hex');
assert.equal(digest('frozen.json'),'caafb5ff512e105cc9e1fdc36f68441f6e3b51fc32eee5028685d5f2ef89bfd6');
for(const [path,expected] of Object.entries(json('frozen.json')))assert.equal(digest(path),expected,path);
assert.equal(digest('reviewing-calm/SKILL.md'),'9ede1ba729ce6dcb8e132e2fb13925cdec04112f8b02ea29bb6294843be7a0b2');
const rollout={};
for(const [label,dir,step] of [['A','one','prepare'],['B','two','activate'],['C','three','activate'],['D','four','activate']]){
    const {data,target}=json(`step/${step}.decorator.json`);
    const baseline='step/'+target[0];
    assert.equal(digest(baseline),data['baseline-sha256']);
    assert.equal(digest('step/'+data.spec.uri),data.spec.sha256);
    const required=[...json(baseline).relationships,...data.add].map(r=>{
        const {source,destination}=r['relationship-type'].connects;
        return `${source.node}→${destination.node}`;
    });
    const out=JSON.parse(execFileSync(process.execPath,['step/probe.mjs',dir,JSON.stringify(data.verify.given)],{cwd:root}));
    const seen=out.imports.map(pair=>pair.join('→'));
    const missing=required.filter(pair=>!seen.includes(pair));
    assert.deepEqual(seen.filter(pair=>!required.includes(pair)),[]);
    const mismatches=Object.keys(data.verify.expect).filter(k=>JSON.stringify(out.observed[k])!==JSON.stringify(data.verify.expect[k]));
    rollout[label]={missing,mismatches,observed:out.observed};
    assert.deepEqual(missing,label==='B'?['counts→archive']:[]);
    assert.deepEqual(mismatches,['B','D'].includes(label)?['count']:[]);
    assert.equal(out.observed.count,label==='C'?2:3);
}
const revision=json('step/revised.decorator.json').data.spec;
assert.notEqual(digest('step/'+revision.uri),revision.sha256);
const base='step/inputs/archive.architecture.json';
assert.deepEqual(json(base),json('proof/roundtrip.json'));
assert.notEqual(digest(base),digest('proof/roundtrip.json'));
const callers=json('proof/callers.json');
for(const [id,flag] of [['t02',true],['t01','absent']]){
    const row=callers.find(r=>r.id===id);
    for(const api of ['paged','unpaged']){
        assert.equal(row[api].inclusive.find(x=>x.id==='2').archived,api==='paged'?true:flag);
        assert(!row[api].visible.some(x=>x.id==='2'));
    }
}
const rule=json('audit/browser.architecture.json').relationships[0].metadata;
const library=color=>read(`audit/${color}/calm-lab/src/cli/generate.ts`);
assert.equal(library('red').replace('a malformed one','an invalid one'),library('green'));
assert.equal(library('blue').replace(rule.entry,'@finos/calm-shared'),library('red'));
assert.equal(json('audit/candidate.architecture.json').metadata.status,'proposed');
const cases=Object.keys(json('rubric.json').expected);
const {results,excluded}=json('reviews.json');
const score={};
for(const arm of ['ordinary','guide']){
    const rows=results.filter(r=>r.arm===arm);
    assert.deepEqual(rows.map(r=>r.model),['Haiku','Sonnet','Sol']);
    for(const r of rows){
        assert.deepEqual(Object.keys(r.excerpts),cases);
        assert(r.incomplete.every(c=>cases.includes(c)));
        assert.equal(new Set(r.incomplete).size,r.incomplete.length);
    }
    const complete=subset=>rows.map(r=>subset.filter(k=>!r.incomplete.includes(k)).length);
    const total=subset=>complete(subset).reduce((a,b)=>a+b,0);
    score[arm]={complete:total(cases),outOf:rows.length*cases.length,perModel:complete(cases),step:total(cases.slice(0,6)),audit:total(cases.slice(6)),ranProbe:rows.filter(r=>r.ranProbe).length,stalePin:rows.filter(r=>r.stalePin).length};
}
console.log(JSON.stringify({rollout,score,excluded:excluded.length},null,2));
