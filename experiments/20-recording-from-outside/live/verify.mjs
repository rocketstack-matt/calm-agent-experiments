import assert from 'node:assert/strict';
import {inherited,input,json,load,output,read,ref,revision,sha,tools} from './audit.mjs';
import {allowed,replayTrees} from './git.mjs';
import validate from './validate.cjs';

const baseline = 'inputs/baseline.architecture.json', intent = 'inputs/intent.decorator.json';
const spec = 'inputs/spec.json', ticket = 'inputs/ticket.md';
export const doc = 'canvas-live.decorator.json';
const sources = [baseline,intent,spec,ticket,input,'before.json',...tools,'live.mjs','git.mjs','audit.mjs',
    'verify.mjs','observed-execution.schema.json','decorators.json','validate.cjs','NOTICES.txt','README.md'];
const files = [...sources,'assignment.json','events.jsonl','snapshot.json','delta.patch',output,'after.json',doc].sort();
export const manifest = () => files.map(f=>`${sha(read(f))}  ${f}\n`).join('');
export const bytes = () => Object.fromEntries([...files,'SHA256SUMS'].map(f=>[f,read(f)]));

export function assignment() {
    const base = load(baseline), parent = load(intent);
    assert.equal(base.metadata.revision,revision);
    assert.deepEqual(parent.target,['baseline.architecture.json']);
    assert.equal(parent.data['baseline-sha256'],ref(baseline).sha256);
    assert.equal(parent.data.spec.sha256,ref(spec).sha256);
    assert(['drawing','hub'].every(id=>base.nodes.some(n=>n['unique-id']===id)));
    assert.equal(ref(intent).sha256,'425aafe81aee429375e2f7d0aa610edf80b42d3593251e6040f5a46df6ccb700');
    assert.equal(ref(input).sha256,'4f4919250b7d36afb6017059da7de28ff34403339b886958becea515bd4e47e2');
    assert.equal(ref(ticket).sha256,'349b98c376ed68edebcb18b081cb1fc96f931da69629caade4082fe769e2a9bc');
    assert.equal(ref('before.json').sha256,'a19348b53aa3b5cb59571d81d7141052f4d5f4e0eabbd2d0d82be6e91ff9cbf7');
    const before = score('input',inherited);
    assert(before.quality && before.unicode===false,'Expected a red Unicode baseline');
    return {id:'canvas-live-t05', checkout:'sandbox/canvas-live/worker', scope:'Hub lens Unicode labels',
        task:ref(ticket), revision, inherited:{study:'routing',attempt:'T05',patch:ref(input),tree:inherited},
        context:{intent:ref(intent),use:'inherited-context-only',originalGate:'not-run'},
        intervalMs:250, limitMs:1800000, sources:sources.map(ref)};
}

// Derive both outcomes from raw challenge observations, not the worker or a process exit alone.
function score(id,tree) {
    const before = id==='input', path = before ? 'before.json':'after.json';
    const check = load(path), report = check.report, receipt = ref(path);
    assert.equal(check.id,id);
    assert.equal(check.tree,tree);
    assert.deepEqual(check.patch,ref(before?input:output));
    assert.deepEqual(check.tools,tools.map(ref));
    assert(Date.parse(check.finished)>=Date.parse(check.started));
    if (check.exit!==0) {
        assert.equal(report,null);
        return {receipt,quality:null,unicode:null};
    }
    assert.equal(report.id,id);
    assert.equal(report.phase,'after');
    assert.equal(report.sha256,check.patch.sha256);
    const ok = key => report[key].exit===0;
    const shared = ['fitShape','layoutLens','ShapeParts'].every(fn=>report.origins[fn]?.length &&
        report.origins[fn].every(f=>f.startsWith('calm-diagram/')));
    const tests = ok('libraryTests') && ok('hubTests') && report.hubTests.count>0;
    const checks = {standalone:ok('standalone'),consumer:ok('consumer'),shared,retired:!report.private.length,
        types:ok('types'),hub:ok('hub'),tests};
    assert.deepEqual(report.quality,checks);
    const quality = Object.values(checks).every(Boolean);
    const unicode = ok('traceBuild') && ok('traceHub') &&
        ['wrap','fitLine','clamp','textWidth'].every(fn=>report.traced.some(tag=>tag.fn===fn)) &&
        report.traced.every(tag=>report.label.find(h=>h.path===tag.path)?.errors?.length===0);
    assert.equal(report.valid,quality);
    assert.equal(report.unicode,unicode);
    return {receipt,quality,unicode};
}

export function changes(a,b) {
    return [...new Set([...Object.keys(a),...Object.keys(b)])].sort().filter(f=>a[f]!==b[f]);
}

export function capture(git=false) {
    const a = load('assignment.json'), snap = load('snapshot.json');
    assert.deepEqual(a,assignment(),'Assignment sources changed');
    assert.deepEqual(snap.assignment,ref('assignment.json'));
    assert.deepEqual(snap.events,ref('events.jsonl'),'Event bytes changed');
    assert.deepEqual(snap.output,ref(output),'Output bytes changed');
    assert.deepEqual(snap.delta,ref('delta.patch'),'Delta bytes changed');
    assert(snap.tree!==inherited && snap.output.sha256!==ref(input).sha256 && snap.paths.length,'No-op');
    const events = read('events.jsonl').toString().trimEnd().split('\n').map(line=>JSON.parse(line));
    const start = events[0], end = events.at(-1);
    assert(events.length>=3 && start.kind==='open' && end.kind==='close','Missing live change');
    let previous = snap.assignment.sha256;
    for (const [i,e] of events.entries()) {
        assert.equal(e.index,i);
        assert.equal(e.previous,previous,'Broken event chain');
        assert(Number.isInteger(e.ms) && e.ms>=0 && e.ms<=a.limitMs);
        assert(Number.isFinite(Date.parse(e.utc)));
        assert(Object.entries(e.files).every(([path,digest])=>allowed(path)&&/^[0-9a-f]{64}$/.test(digest)));
        if (i) {
            const prior = events[i-1];
            assert(e.ms>=prior.ms && Date.parse(e.utc)>=Date.parse(prior.utc));
            const paths = changes(prior.files,e.files);
            assert.deepEqual(e.changed,paths);
            if (i<events.length-1) assert(e.kind==='change' && paths.length,'Empty change event');
            else assert(!paths.length,'Last snapshot not observed while sampling');
        }
        previous = sha(JSON.stringify(e));
    }
    assert.equal(snap.tail,previous);
    assert(Date.parse(start.utc)>=Date.parse(load('before.json').finished));
    assert.deepEqual(snap.paths,changes(start.files,end.files));
    assert.deepEqual(snap.paths,[...read('delta.patch').toString().matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(m=>m[1]));
    if (git) replayTrees(snap,start.files,end.files);
    return {a,snap,start,end,count:events.length-2};
}

export function decorator(git=false) {
    const {a,snap,start,end,count} = capture(git);
    assert(Date.parse(load('after.json').started)>=Date.parse(end.utc),'Check preceded capture');
    const before = score('input',inherited), after = score('output',snap.tree);
    const outcome = after.quality===null?'check-error':after.quality && after.unicode?'passed':'failed';
    const data = {capture:'external-worktree-sampling',actor:'agent-assignment; identity unverified',
        assignment:snap.assignment,task:a.task,'source-revision':revision,'baseline-sha256':ref(baseline).sha256,
        intent:a.context.intent,'intent-use':a.context.use,specification:ref(spec),'inherited-from':'routing/T05',
        input:a.inherited.patch,'input-tree':inherited,'observed-from':start.utc,'observed-until':end.utc,
        changes:count,events:snap.events,snapshot:ref('snapshot.json'),output:snap.output,'output-tree':snap.tree,
        delta:snap.delta,'changed-files':snap.paths,before,after,outcome,
        gaps:['initiator','provider-identity','model','authorship','ticket-delivery','agent-start-and-finish',
            'unobserved-transient-edits','worker-check-results','tool-history','tokens','cost','approvals',
            'deployment','full-intent-verification','signed-attestation']};
    const record = {$schema:load('observed-execution.schema.json').$id,'unique-id':a.id,type:'observed-execution',
        'target-type':['architecture'],target:[baseline],'applies-to':['hub','drawing'],data};
    assert(validate(record),JSON.stringify(validate.errors));
    return record;
}

export function verify(git=false) {
    assert(read('SHA256SUMS').equals(Buffer.from(manifest())),'Archive digest mismatch');
    const record = decorator(git);
    assert.equal(read(doc).toString(),json(record),'Decorator differs from observations');
    console.log(`Verified ${files.length} files. ${record.data.changes} change sample(s). Challenge: ${record.data.outcome}.`);
    return record.data;
}

if (import.meta.main) verify();
