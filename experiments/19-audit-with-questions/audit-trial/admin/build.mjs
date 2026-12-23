// Coordinator only: make independent copies. The original pack is read-only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { deriveKey } from './key.mjs';

const root = dirname(import.meta.dirname);
const ref = process.argv[2] || join(root, '../execution/pack');
const sha = b => createHash('sha256').update(b).digest('hex');
const json = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const arms = { ac5b87: 'matched', '6d0623': 'ordinary', '2703ed': 'primary', d23850: 'decorators' };
assert(!fs.existsSync(join(root, 'manifest.json')), 'Frozen. Rebuild in a clean directory.');
assert(!fs.existsSync(join(root, 'packets')), 'Do not overwrite an existing packet.');
const sums = fs.readFileSync(join(ref, 'SHA256SUMS'));
assert.equal(sha(sums), '2359abcaf1fa3d344fa5fa65f8bec26d126b4baf3c92ab5560a5b51a7d4cb78c');
const source = new Map();
const records = new Map();
for (const line of sums.toString().trim().split('\n')) {
    const [hash, name] = line.split('  ');
    assert(name && !name.includes('..') && !name.startsWith('/'));
    const isRecord = /^[RET]\d\d(-M)?\.decorator\.json$/.test(name);
    const [study, folder] = name.split('/');
    const isEvidence = ['repair','escalation','routing'].includes(study) && [
        'allocation.json','usage.json','dispatch.json','route.mjs','advisory.md','mandatory.md',
        'job.md','ticket.md','cases.json','inputs','start','originals','reference','control.json',
        'patches','gate','calibration','before','after','post','follow','timing','host','holdout','mixed'
    ].includes(folder);
    if (!isRecord && !isEvidence) continue;
    assert(!/README|report|protocol|\.html/i.test(name));
    const data = fs.readFileSync(join(ref, name));
    assert.equal(sha(data), hash, name);
    (isRecord ? records : source).set(name, data);
}
assert.equal(records.size, 101);

// Ordinary job dashboard export. No decorator, reconstructed paths, study scores or gold labels.
const get = name => JSON.parse(source.get(name));
const jobs = {};
for (const study of ['repair','escalation','routing']) {
    const allocation = `${study}/allocation.json`;
    for (const { id, from, policy, model, follow } of get(allocation)) {
        for (const maintenance of [false,true]) {
            const stem = `${study}/${maintenance ? `follow/${id}` : `patches/${id}-extract`}`;
            if (maintenance && !source.has(`${stem}.json`)) continue;
            const log = get(`${stem}.json`);
            const audit = `${study}/${maintenance ? 'after' : 'before'}/${id}.json`;
            const gate = `${study}/${maintenance ? 'post' : 'gate'}/${id}.json`;
            const check = source.has(gate) ? get(gate) : null;
            const files = {
                allocation, saves: `${stem}.json`, output: `${stem}.patch`, audit,
                input: `${study}/${maintenance ? `patches/${id}` : `start/${from}`}-extract.patch`,
                ...(check && { gate }), ...(!maintenance && { initial: `${study}/calibration/${from}.json` })
            };
            for (const f of Object.values(files)) assert(source.has(f), f);
            jobs[id + (maintenance ? '-M' : '')] = {
                start: maintenance ? id : from, model: maintenance ? follow ?? model : model,
                ...(maintenance ? {} : { policy }), utc: log.clock.utc,
                savedMs: Math.max(...log.saves.filter(s => s.eligible).map(s => s.ms)),
                inputHash: log.input, outputHash: log.sha256, gatePass: check?.pass ?? null,
                ...(!maintenance && { forward: check.forward }), auditValid: get(audit).valid,
                unicode: get(audit).unicode, files
            };
        }
    }
}
assert.equal(Object.keys(jobs).length, 101);
const ordinary = new Map([['jobs.json', json(jobs)], ['files.sha256', Buffer.from(
    [...source].map(([f,b]) => `${sha(b)}  ${f}\n`).join(''))]]);

// The matched export is ordinary run JSON, not a CALM document. Preserve every run fact.
const matched = new Map();
const suffix = name => name.replace('.decorator.json', '.run.json');
function convert(name) {
    const file = suffix(name);
    if (matched.has(file)) return { uri: file, sha256: sha(matched.get(file)) };
    const d = JSON.parse(records.get(name));
    const run = { runId: d['unique-id'], architecture: d.target[0], scope: d['applies-to'], ...d.data };
    if (d.data.parent) {
        assert.equal(sha(records.get(d.data.parent.uri)), d.data.parent.sha256);
        run.parent = convert(d.data.parent.uri);
    }
    const encoded = json(run);
    const { runId, architecture, scope, ...data } = JSON.parse(encoded);
    if (data.parent) {
        const original = data.parent.uri.replace('.run.json', '.decorator.json');
        assert.equal(sha(matched.get(data.parent.uri)), data.parent.sha256);
        data.parent = { uri: original, sha256: sha(records.get(original)) };
    }
    assert.deepEqual({
        $schema: 'https://example.org/calm/prototypes/change-execution/0.1/schema.json',
        'unique-id': runId, type: 'change-execution', 'target-type': ['architecture'],
        target: [architecture], 'applies-to': scope, data
    }, d, name);
    matched.set(file, encoded);
    return { uri: file, sha256: sha(encoded) };
}
for (const name of records.keys()) convert(name);
assert.equal(matched.size, records.size);

// Two transport challenges AFTER every lookup was prepared. Do not change the reference pack.
const missing = 'routing/post/t09.json', overwritten = 'routing/post/t08.json', substitute = 'routing/post/t07.json';
const controls = { missing, overwritten, substitute, original: { [missing]: sha(source.get(missing)), [overwritten]: sha(source.get(overwritten)) } };
source.delete(missing);
source.set(overwritten, source.get(substitute));
const questions = fs.readFileSync(join(root, 'admin/questions.md'));
const supplements = { primary: new Map(), ordinary, matched, decorators: records };
for (const [code, arm] of Object.entries(arms)) {
    const dest = join(root, 'packets', code);
    for (const [name, bytes] of [...source, ['questions.md', questions], ...supplements[arm]]) {
        const file = join(dest, name);
        fs.mkdirSync(dirname(file), {recursive: true});
        fs.writeFileSync(file, bytes, {flag: 'wx'});
    }
}
const key = deriveKey(join(root, 'packets', '2703ed'));
for (const code of Object.keys(arms)) assert.deepEqual(deriveKey(join(root, 'packets', code)), key);
fs.writeFileSync(join(root, 'admin/key.json'), json(key));
fs.mkdirSync(join(root, 'responses'), {recursive: true});
console.log('Created', source.size, 'primary files per arm,', Object.keys(key).length, 'decisions.');
fs.writeFileSync(join(root, 'admin/design.json'), json({ arms, referenceManifest: sha(sums), controls }));
