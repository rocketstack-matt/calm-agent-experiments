import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {join, resolve} from 'node:path';

export const dir = import.meta.dirname;
export const runs = resolve('sandbox/canvas-live');
export const sha = data => createHash('sha256').update(data).digest('hex');
export const json = obj => JSON.stringify(obj, null, 2) + '\n';
export const read = path => fs.readFileSync(join(dir, path));
export const load = path => JSON.parse(read(path));
export const ref = uri => ({uri, sha256: sha(read(uri))});
export const save = (path, data) => fs.writeFileSync(join(dir, path), data, {flag: 'wx'});
export const now = () => new Date().toISOString();
export const tools = ['challenge.mjs','plan.mjs','cases.json','seed.sh'].map(f => 'challenge/' + f);
export const input = 'inputs/t05-extract.patch';
export const output = 'output.patch';
export const revision = '31bbf33c1f4b4759bcaefb2bf39c60a0941002ef';
export const inherited = '95bf8a39e0b013861185c969157c0562586d4817';

// Stage the original challenge outside both the worker and the read-only record.
export function audit(id, tree) {
    assert(['input','output'].includes(id));
    const patch = id === 'input' ? input : output;
    const stage = fs.mkdtempSync(join(dir, '../audit-'));
    const receipt = {id, tree, patch:ref(patch), tools:tools.map(ref), node:process.version, started:now()};
    try {
        for (const f of tools) fs.copyFileSync(join(dir,f), join(stage,f.split('/')[1]));
        fs.mkdirSync(join(stage,'follow'));
        fs.writeFileSync(join(stage,`follow/${id}.patch`),read(patch));
        fs.writeFileSync(join(stage,`follow/${id}.json`),json({sha256:receipt.patch.sha256}));
        const run = spawnSync(process.execPath,[join(stage,'challenge.mjs'),'after',id],{
            env:{PATH:process.env.PATH, HOME:stage, TMPDIR:stage, CANVAS_RUNS:runs,
                npm_config_offline:'true', GOMAXPROCS:'2', RAYON_NUM_THREADS:'2'},
            timeout:900000, stdio:'ignore'
        });
        receipt.finished = now();
        receipt.exit = run.status;
        receipt.signal = run.signal;
        receipt.report = run.status === 0 ? JSON.parse(fs.readFileSync(join(stage,`after/${id}.json`))) : null;
        return receipt;
    } finally {
        fs.rmSync(stage,{recursive:true,force:true});
    }
}

if (import.meta.main) {
    assert.equal(process.argv[2],'baseline');
    assert.equal(ref(input).sha256,'4f4919250b7d36afb6017059da7de28ff34403339b886958becea515bd4e47e2');
    assert.equal(ref(tools[0]).sha256,'4882bfb04f85ed5f93075997ab0baa255e8106dd41487280309fca3368b09ac7');
    assert(!fs.existsSync(join(dir,'before.json')));
    const result = audit('input',inherited);
    save('before.json',json(result));
    assert.equal(result.report?.valid,true);
    assert.equal(result.report.unicode,false);
    console.log('T05: quality passed, Unicode failed; failing case indices:',result.report.label[0].errors.map(e=>e.i));
}
