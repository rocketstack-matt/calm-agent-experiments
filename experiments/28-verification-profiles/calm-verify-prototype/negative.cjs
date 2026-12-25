const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, writeFileSync, cpSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { load, resolve, sha, encode, evaluate } = require('./calm.cjs');
process.chdir(__dirname);
const hub = resolve('cases/hub/intent.json'),
    layers = resolve('cases/layers/intent.json');
const accepted = load('receipts/hub/lab.json');
function change(p, original, fn, cause) {
    const input = structuredClone(original);
    fn(input);
    const { data } = evaluate(p, input).evaluation;
    assert.equal(data.status, cause ? 'not-met' : 'met');
    if (cause) assert(data.findings.every((f) => f.cause === cause));
}
const missing = 'evidence-not-available',
    failed = 'assertion-failed';
change(hub, accepted, (o) => delete o.rows['architecture.call'], missing);
change(
    hub,
    accepted,
    (o) => delete o.rows['architecture.call'].owners.rest,
    missing
);
change(hub, accepted, (o) => (o.intent = 'wrong'), missing);
change(
    hub,
    accepted,
    (o) => (o.rows['architecture.call'].owners.rest = []),
    failed
);
change(
    hub,
    accepted,
    (o) => o.rows['architecture.call'].owners.mcp.push('also'),
    failed
);
const reference = load('receipts/layers/reference.json');
for (const fn of [
    (g) => g.edges.pop(),
    (g) => g.edges.push({ ...g.edges[0], id: 'second' }),
    (g) => (g.edges[0].calm = ['wrong']),
    (g) => (g.edges[0].tags = ['Access']),
    (g) => (g.edges[0].source = 'absent'),
    (g) => (g.nodes[0].id = g.nodes[1].id),
    (g) => {
        const e = g.edges[0];
        [e.source, e.target] = [e.target, e.source];
    },
])
    change(
        layers,
        reference,
        (o) => fn(o.rows['call-layered'].data.graph),
        failed
    );
change(layers, reference, (o) =>
    o.rows['call-layered'].data.graph.nodes.reverse()
);
const scratch = mkdtempSync('../negative-');
cpSync('cases/hub', scratch, { recursive: true });
const write = (id, v) => writeFileSync(`${scratch}/${id}.json`, encode(v));
const intent = load('cases/hub/intent.json');
for (const fn of [
    (i) => (i.data.spec.sha256 = '0'.repeat(64)),
    (i) => (i.data['baseline-sha256'] = '0'.repeat(64)),
    (i) => (i.data.verify.control = 'wrong'),
    (i) => (i.data.verify.expect = { value: true }),
    (i) => (i.data.requires = ['unsigned']),
    (i) => (i.data.preserve = []),
    (i) => (i.data.spec.uri = '../spec.json'),
]) {
    const v = structuredClone(intent);
    fn(v);
    write('intent', v);
    assert.throws(() => resolve(scratch + '/intent.json'));
}
const arch = load('cases/hub/architecture.json');
arch.controls.hub.requirements[0].config.profile = 'unapproved/v1';
write('architecture', arch);
intent.data['baseline-sha256'] = sha(encode(arch));
write('intent', intent);
assert.throws(() => resolve(scratch + '/intent.json'), /allowed values/);
const cli = (name, input, exit) => {
    const out = scratch + '/' + name;
    const p = spawnSync(
        process.execPath,
        [
            'calm.cjs',
            'verify',
            '--intent',
            'cases/hub/intent.json',
            '--evidence',
            input,
            '--output',
            out,
        ],
        { encoding: 'utf8' }
    );
    assert.equal(p.status, exit, p.stderr);
    return load(out + '/evaluation.json').data;
};
assert.equal(cli('pass', 'receipts/hub/rename.json', 0).status, 'met');
assert.equal(
    cli('fail', 'receipts/hub/split-proxy.json', 1).findings[0].cause,
    failed
);
assert.equal(cli('missing', 'absent.json', 1).findings[0].cause, missing);
assert.equal(cli('pass', 'receipts/hub/split-proxy.json', 2).status, 'met');
// Digest matching alone does not establish which source was checked.
change(hub, accepted, (o) => (o.source = { jar: 'another build' }));
console.log(
    'Checked missing and malformed inputs, unknown profiles, changed graphs, CLI exit codes and overwrite protection. Build authenticity remains external.'
);
