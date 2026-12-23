import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {audit,dir,inherited,json,load,now,output,read,ref,runs,save,sha} from './audit.mjs';
import {allowed,lens,snapshot} from './git.mjs';
import {assignment,bytes,capture,changes,decorator,doc,manifest,verify} from './verify.mjs';

const control = join(dir,'../control');
const flag = name => join(control,name);
const worker = join(runs,'worker');
const exists = name => fs.existsSync(flag(name));
const stamp = (name,value) => fs.writeFileSync(flag(name),value,{flag:'wx'});

function sample(cwd) {
    const hashes = {};
    for (const name of fs.readdirSync(join(cwd,lens),{recursive:true}).sort()) {
        const path = lens+name;
        if (!allowed(path)) continue;
        const file = join(cwd,path);
        assert(fs.realpathSync(file)===file && fs.lstatSync(file).isFile(),'Not a regular source file');
        hashes[path] = sha(fs.readFileSync(file));
    }
    return hashes;
}

function preflight(cwd) {
    assert(process.version.startsWith('v26.'),'Use Node 26');
    const a = assignment(), initial = snapshot(cwd);
    assert.equal(initial.tree,inherited,'Checkout changed before observation');
    assert.deepEqual(initial.initial,sample(cwd),'Different files before observation');
    return a;
}

export async function record(cwd=worker) {
    const a = preflight(cwd);
    fs.mkdirSync(control);
    try {
        save('assignment.json',json(a));
        save('events.jsonl','');
        const opened = ref('assignment.json'), t0 = performance.now();
        let index = 0, previous = opened.sha256, last = {}, polls = 0;
        const emit = (kind,files) => {
            const changed = changes(last,files);
            if (kind==='change' && !changed.length) return;
            const line = JSON.stringify({index:index++,kind,utc:now(),ms:Math.floor(performance.now()-t0),
                polls,previous,changed:kind==='open'?[]:changed,files});
            fs.appendFileSync(join(dir,'events.jsonl'),line+'\n');
            previous = sha(line);
            last = files;
        };
        emit('open',sample(cwd));
        stamp('ready',String(process.pid));
        console.log('READY',opened.sha256);
        while (!exists('stop')) {
            assert(performance.now()-t0<a.limitMs,'Recording timed out');
            await delay(a.intervalMs);
            if (exists('stop')) break;
            polls++;
            try { emit('change',sample(cwd)); }
            catch (e) { if (e.code!=='ENOENT') throw e; } // A rename can race a sample.
            const tick = new Date();
            fs.utimesSync(flag('ready'),tick,tick);
        }
        const result = snapshot(cwd);
        emit('close',result.final);
        assert.deepEqual(ref('assignment.json'),opened,'Assignment modified during capture');
        save(output,result.patch);
        save('delta.patch',result.delta);
        save('snapshot.json',json({assignment:opened,events:ref('events.jsonl'),tail:previous,
            tree:result.tree,paths:result.paths,output:ref(output),delta:ref('delta.patch')}));
        capture(true);
        const digest = ref('snapshot.json').sha256;
        stamp('closed',digest);
        console.log('CLOSED',digest);
    } catch (err) {
        stamp('failed',json({utc:now(),reason:err.message==='No-op'?'No-op':'Incomplete or invalid capture'}));
        throw err;
    }
}

export function ready() {
    assert(exists('ready') && !exists('stop') && !exists('failed'),'Recorder not running');
    assert(Date.now()-fs.statSync(flag('ready')).mtimeMs<5000,'Stale recorder');
    process.kill(Number(fs.readFileSync(flag('ready'))),0);
    assert.deepEqual(load('assignment.json'),assignment());
    console.log('READY',ref('assignment.json').sha256,'events:',read('events.jsonl').toString().trim().split('\n').length);
}

export async function stop() {
    ready();
    stamp('stop',now());
    const deadline = performance.now()+15000;
    while (!exists('closed') && !exists('failed') && performance.now()<deadline) await delay(50);
    assert(exists('closed'),'Recorder did not close successfully; inspect its output');
    const digest = fs.readFileSync(flag('closed'),'utf8');
    assert.equal(digest,ref('snapshot.json').sha256);
    console.log('CLOSED',digest,'\nChanged:',load('snapshot.json').paths.join(', '));
}

export async function finalize(anchor) {
    assert(!exists('failed') && exists('closed'),'No successful capture');
    const digest = fs.readFileSync(flag('closed'),'utf8');
    assert.equal(anchor??digest,digest,'Unexpected stop receipt');
    assert.equal(ref('snapshot.json').sha256,digest,'Snapshot changed after close');
    assert(!fs.existsSync(join(dir,'after.json')),'Already finalized');
    const {snap} = capture(true);
    stamp('finalizing',now());
    const result = audit('output',snap.tree);
    save('after.json',json(result));
    assert.equal(ref('snapshot.json').sha256,digest,'Snapshot changed while checking');
    const record = decorator(true);
    save(doc,json(record));
    save('SHA256SUMS',manifest());
    verify();
    const {zipSync} = await import('fflate');
    const zip = zipSync(bytes(),{level:7});
    save('../canvas-live.zip',zip);
    console.log('Archive SHA-256',sha(zip));
    return record.data.outcome;
}

if (import.meta.main) {
    assert.equal(runs,resolve(dir,'../../../../..','sandbox/canvas-live'),'Run from the repository root');
    switch (process.argv[2]) {
        case 'preflight': preflight(worker); console.log('T05 prepared:',inherited); break;
        case 'record': await record(); break;
        case 'ready': ready(); break;
        case 'stop': await stop(); break;
        case 'finalize': if (await finalize(process.argv[3])!=='passed') process.exitCode=2; break;
        case 'verify': verify(true); break;
        case 'replay': {
            const evidence = verify(true);
            for (const [id,tree,path] of [['input',inherited,'before.json'],['output',evidence['output-tree'],'after.json']]) {
                const fresh = audit(id,tree), saved = load(path);
                assert.equal(fresh.exit,0,`Replay check did not complete: ${id}`);
                assert.deepEqual(fresh.report,saved.report,`Replay differs: ${id}`);
                console.log(id,'reproduced; quality:',fresh.report.valid,'Unicode:',fresh.report.unicode);
            }
            break;
        }
        default: throw Error('Use preflight, record, ready, stop, finalize [snapshot-sha256], verify or replay');
    }
}
