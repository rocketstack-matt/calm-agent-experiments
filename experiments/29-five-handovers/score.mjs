import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const read = file => JSON.parse(readFileSync(file));
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const agent = 'snapshots/agents/cedar5';
const brief = execFileSync('sh', ['calm', 'context', '--intent', 'intent.json', '--element', 'flow-undo'], { cwd: `${agent}/packet` });
assert.deepEqual(brief, readFileSync(`${agent}/calm-undo-context.log`));

const summary = read('snapshots/summary.json');
assert.deepEqual(Object.keys(summary).sort(), ['birch5', 'birch5-repair', 'cedar5', 'cedar5-repair', 'reference', 'upstream']);
for (const [name, saved] of Object.entries(summary)) {
    const upstream = name === 'upstream';
    const reference = name === 'reference';
    const repaired = name.endsWith('-repair');
    const folder = upstream ? 'snapshots/upstream' : `${reference ? 'snapshots/' : ''}review/scores/${name}`;
    const job = hash(`${folder}/job.json`);
    const timed = scenario => {
        const variant = repaired && scenario === 'publication' ? 'publication-repair' : scenario;
        const result = read(upstream ? `${folder}/${scenario}.json` : `snapshots/${variant}/${name}.json`);
        assert.equal(result.binding.job, job);
        assert.equal(result.binding.probe, hash(`snapshots/${variant}/probe.mjs`));
        for (const c of result.cases) assert.deepEqual(c.afterRestart, c.final);
        return Object.fromEntries(result.cases.map(c => [c.schedule, c]));
    };
    const undo = timed('undo-order');
    assert.equal(undo['writer-first'].status, 409);
    assert.equal(undo['undo-first'].status, 200);
    for (const order of ['writer-first', 'undo-first']) assert.equal(undo[order].afterRestart, 'independent');
    const { status, afterRestart, events } = undo.overlap;
    assert(events[2].paused && events[3].writer === 200 && events[3].readBack === 'independent' && events[4].resume);
    assert.deepEqual(saved['undo-order'], { status, afterRestart, safeUndo: status === 409 && afterRestart === 'independent' });
    const publish = timed('publication');
    assert.deepEqual(publish['release-first'].final, ['1.0.0', '1.1.0', '1.2.0-SNAPSHOT']);
    assert.deepEqual(publish['apply-first'].final, ['1.0.0', '1.1.0']);
    assert.deepEqual(saved.publication.store, publish.store.afterRestart);
    assert.deepEqual(publish.store.afterRestart, ['1.0.0', '1.1.0', '1.1.0-SNAPSHOT']);
    if (upstream) continue;

    const suites = ['snapshot/public-storage', reference ? 'snapshot/public-browser' : 'compatible/public-browser', 'snapshot/private-storage', 'final-ui/private-browser'];
    const findings = read(`${folder}/findings.json`);
    let total = 0;
    for (const [i, suite] of suites.entries()) {
        const path = `${folder}/${suite}/report.json`;
        const { binding, rows } = read(path);
        assert.equal(binding.assignmentSha256, job);
        assert.equal(hash(path), findings.checks[suite].report);
        assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
        for (const r of rows) assert.equal(r.pass, isDeepStrictEqual(r.actual, r.expected), r.id);
        const passed = rows.filter(r => r.pass).length;
        assert.equal(passed, saved.matches[i]);
        assert.equal([45, 21, 264, 115][i] - rows.length, saved.missing[i]);
        total += passed;
    }
    assert.equal(total, saved.comparable);
    if (!repaired) continue;
    for (const attempt of ['repeat-one', 'repeat-two']) {
        const { rows, binding } = read(`${folder}/${attempt}/private-browser/report.json`);
        assert.equal(binding.assignmentSha256, job);
        assert.equal(rows.length, 115);
        assert.equal(rows.filter(r => isDeepStrictEqual(r.actual, r.expected)).length, saved.privateBrowserReplicates[attempt].passed);
    }
    const counts = new Map();
    assert.equal(saved.fiveWaves.folders.length, 5);
    for (const dir of saved.fiveWaves.folders) {
        const paths = readFileSync(`${dir}/stat.tsv`, 'utf8').trimEnd().split('\n').map(s => s.split('\t')[2]);
        for (const path of new Set(paths)) counts.set(path, (counts.get(path) ?? 0) + 1);
    }
    assert.equal(counts.size, saved.fiveWaves.distinctPaths);
    assert.equal([...counts.values()].filter(n => n > 1).length, saved.fiveWaves.revisited);
}
