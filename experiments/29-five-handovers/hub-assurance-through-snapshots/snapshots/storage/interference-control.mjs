// Negative calibration only. Make one extra real write after the correct refusal. Never alter a response.
import {randomUUID} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {doc, named, snap} from './fixtures.mjs';

const root = import.meta.dirname;
const run = randomUUID();
const out = `${root}/results/private-storage-${run}`;
mkdirSync(root + '/results', {recursive: true});
process.env.STORAGE_RUN = run;
process.env.ASSIGNMENT = import.meta.filename;
process.env.TARGET = resolve(root, '../reference/lab');
process.env.JAVA_HOME ??= resolve(root, '../../alder/toolchain/jdk');
delete process.env.HUB_RUNTIME;

const send = globalThis.fetch;
let intervention;
globalThis.fetch = async (url, options) => {
    const response = await send(url, options);
    if (intervention || response.status !== 409 || !url.endsWith('/proposals/apply')) return response;
    const {undo, proposal} = JSON.parse(options.body);
    if (!undo || proposal.document.title !== 'Preserve manual') return response;
    const origin = new URL(url).origin;
    if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw Error('Not a disposable Hub');
    const path = named('manual', snap(1));
    const body = {...proposal.document, nodes: doc('unobserved overwrite').nodes, $id: 'https://hub.example.test' + path};
    const changed = await send(origin + path, {method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(18000),
        headers: {'Remote-User': 'alice', 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
    intervention = {origin, path, body, user: 'alice', method: 'POST', status: changed.status, reply: await changed.text()};
    return response;
};

await import('./private-storage.mjs');
const report = JSON.parse(readFileSync(out + '/report.json'));
const expected = ['stale-no-write', 'metadata-intact', 'intervention-intact', 'new-proposal'].map(id => 'storage.private.manual.' + id);
const missed = expected.filter(id => !report.summary.failed.includes(id));
const refusalPassed = report.rows.some(r => r.id === 'storage.private.manual.stale-undo' && r.pass);
const detected = intervention?.status === 200 && refusalPassed && !missed.length && process.exitCode === 1;
writeFileSync(out + '/intervention.json', JSON.stringify({intervention, missed, refusalPassed, detected}, null, 2) + '\n');
console.log('CONTROL', {detected, missed, refusalPassed, ...report.summary});
process.exitCode = detected ? 0 : 1;
