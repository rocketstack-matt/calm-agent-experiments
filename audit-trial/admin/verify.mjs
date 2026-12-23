import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { deriveKey } from './key.mjs';

const root = dirname(import.meta.dirname);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = f => fs.readFileSync(join(root, f));
const inventory = dir => Object.fromEntries(fs.readdirSync(join(root, dir), {recursive:true}).sort().flatMap(f => {
    const file = join(dir, f), stat = fs.lstatSync(join(root, file));
    assert(!stat.isSymbolicLink(), file);
    return stat.isDirectory() ? [] : [[f, sha(read(file))]];
}));

export function verify(freeze = false) {
    const {arms, controls} = JSON.parse(read('admin/design.json'));
    const gold = JSON.parse(read('admin/key.json'));
    const admin = inventory('admin'), packets = {};
    assert.deepEqual(fs.readdirSync(join(root,'packets')).sort(), Object.keys(arms).sort());
    let shared;
    for (const [code, arm] of Object.entries(arms)) {
        const dir = `packets/${code}`, files = inventory(dir);
        assert.equal(files['questions.md'], admin['questions.md']);
        const primary = Object.fromEntries(Object.entries(files).filter(([f]) => f.includes('/')));
        for (const f of Object.keys(primary)) {
            assert(/^(repair|routing|escalation)\//.test(f));
            assert(!/README|report|protocol|\.html|reassessment|\.decorator\.json(?!$)/i.test(f));
            assert(!f.endsWith('.decorator.json') || f.endsWith('/inputs/intent.decorator.json'));
        }
        assert.equal(Object.keys(primary).length, 565);
        assert.equal(primary[controls.missing], undefined);
        assert.equal(primary[controls.overwritten], primary[controls.substitute]);
        assert.notEqual(primary[controls.overwritten], controls.original[controls.overwritten]);
        shared ??= primary;
        assert.deepEqual(primary, shared, 'Unequal evidence');
        const aids = Object.fromEntries(Object.entries(files).filter(([f]) => !f.includes('/') && f !== 'questions.md'));
        if (arm === 'primary') assert.deepEqual(aids, {});
        if (arm === 'ordinary') assert.deepEqual(Object.keys(aids), ['files.sha256','jobs.json']);
        if (arm === 'matched' || arm === 'decorators') {
            assert.equal(Object.keys(aids).length, 101);
            const suffix = arm === 'matched' ? '.run.json' : '.decorator.json';
            assert(Object.keys(aids).every(n => n.endsWith(suffix)));
        }
        packets[code] = aids;
        assert.deepEqual(deriveKey(join(root,dir)), gold, 'Key no longer supported by packet');
    }
    const expected = Buffer.from(JSON.stringify({admin, shared, packets}, null, 2) + '\n');
    if (freeze) {
        assert.deepEqual(fs.readdirSync(join(root,'responses')), []);
        fs.writeFileSync(join(root,'manifest.json'), expected, {flag:'wx'});
    }
    assert(read('manifest.json').equals(expected), 'Frozen packet, questions, key or code changed');
    return sha(expected);
}

if (process.argv[1] === import.meta.filename) {
    console.log('Verified 4 packets, 565 identical primary files each and 11 independently re-derived decisions. Manifest SHA-256:', verify(process.argv[2] === '--freeze'));
}
