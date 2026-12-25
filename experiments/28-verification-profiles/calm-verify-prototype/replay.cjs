const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { resolve, load, sha, encode, evaluate } = require('./calm.cjs');
process.chdir(__dirname);
for (const file of ['frozen.sha256', 'SHA256SUMS']) {
    for (const line of readFileSync(file, 'utf8').trim().split('\n')) {
        const [hash, path] = line.split('  ');
        assert.equal(sha(readFileSync(path)), hash, path);
    }
}
const summary = {},
    results = {};
for (const group of readdirSync('cases')) {
    const p = resolve(`cases/${group}/intent.json`);
    const scores = (results[group] = {});
    for (const name of readdirSync(`receipts/${group}`).sort()) {
        const obs = load(join('receipts', group, name));
        const { evaluation, report } = evaluate(p, obs);
        assert.equal(evaluation.data['report-sha256'], sha(encode(report)));
        assert(
            !report.checks.some((c) => c.outcome === 'evidence-not-available'),
            group + '/' + name
        );
        const good = report.checks.filter((c) => c.outcome === 'passed').length;
        assert.equal(
            evaluation.data.status,
            good === p.cases.length ? 'met' : 'not-met'
        );
        scores[name.slice(0, -5)] = {
            good,
            failed: report.checks
                .filter((c) => c.outcome !== 'passed')
                .map((c) => c.check),
        };
    }
    summary[group] = {
        profile: p.profile,
        checks: p.cases.length,
        inputs: Object.keys(scores).length,
        allPassed: Object.values(scores).filter((s) => !s.failed.length).length,
    };
}
const failed = (key) =>
    Object.keys(results[key])
        .filter((k) => results[key][k].failed.length)
        .sort();
assert.deepEqual(failed('canvas'), [
    'a',
    'b',
    'c',
    'd',
    'e',
    'f',
    't04',
    't10',
    't16',
]);
assert.deepEqual(failed('hub'), [
    'audit',
    'order',
    'size',
    'split-proxy',
    'split-writer',
]);
assert.deepEqual(failed('cards'), ['oneProvider']);
assert.deepEqual(failed('history'), ['overwrite-history']);
assert.deepEqual(results.hub['split-writer'].failed, [
    'architecture.createDecorator',
    'architecture.updateDecorator',
]);
assert.deepEqual(
    Object.values(results.layers).map((x) => x.good),
    [2, 13, 13, 2, 16]
);
assert.deepEqual(failed('meaning'), ['trial']);
assert.deepEqual(
    failed('batching'),
    Array.from({ length: 8 }, (_, i) => 'R' + (i + 1))
);
assert.deepEqual(failed('ownership'), ['duplicate', 'parent', 'renamed']);
assert.deepEqual(failed('effects'), [
    'aliased',
    'delegated',
    'duplicate',
    'parent',
]);
for (const r of load('repairs/results.json')) {
    const row = results.meaning[r.name];
    const independent = load(`repairs/${r.name}/independent.json`);
    assert.equal(independent.matches.public, r.publicScore);
    assert.equal(independent.matches.unseen, r.unseen);
    assert.deepEqual(
        row.failed.filter((c) => !c.startsWith('next-')),
        r.misses
    );
    assert.equal(
        r.records.at(-1).hash,
        load(`receipts/meaning/${r.name}.json`).source.binary
    );
}
assert.deepEqual(
    load('writer-check.json').map((r) => r.http),
    [403, 201, 201, 403]
);
for (const name of readdirSync('samples')) {
    const dir = 'samples/' + name,
        prev = load(dir + '/evaluation.json');
    const report = load(dir + '/report.json');
    assert.equal(
        prev.data['report-sha256'],
        sha(readFileSync(dir + '/report.json'))
    );
    assert.equal(
        report.architecture,
        sha(readFileSync(dir + '/architecture.json'))
    );
    const policy = resolve(
        'cases/' + prev.data.control['unique-id'] + '/intent.json'
    );
    const now = evaluate(policy, report.observation).evaluation;
    now.data['evaluated-at'] = prev.data['evaluated-at'];
    assert.deepEqual(now, prev);
}
console.table(summary);
console.log(
    'Verified all captured decisions. Counts include repeated observations under separate rules.'
);
console.log(
    'The frozen declaration check misclassified renamed, delegated and aliased. The later property check corrected those three cases.'
);
