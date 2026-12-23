import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, matchesGlob } from 'node:path';
import { spawnSync } from 'node:child_process';
import { load, git } from './context.mjs';
import { sandbox, tree } from './fixtures.mjs';
const here = import.meta.dirname,
    audit = load(),
    { root, revision, bindings } = audit.data;
assert.equal(audit.rules.length, 18);
assert.equal(audit.calls.length, 24);
assert(!audit.rules.find((r) => r.id === 'D7'));
const files = git('ls-tree', '-r', '--name-only', revision).trim().split('\n');
for (const b of Object.values(bindings)) {
    for (const p of b.files)
        assert(
            files.some((f) => f.startsWith(root) && matchesGlob(f.slice(root.length), p)),
            p
        );
    for (const t of b.tests) assert(files.includes(t), t);
}
const dir = sandbox();
function run(range, ok = true) {
    const r = spawnSync(join(here, 'calm'), ['context', '--diff', range, '--json'], {
        encoding: 'utf8',
    });
    assert.equal(r.status, ok ? 0 : 2, r.stderr);
    if (ok) return JSON.parse(r.stdout);
    return r.stderr;
}
assert.match(run('--output=bad', false), /argument is ambiguous/);
assert.match(run('HEAD...HEAD', false), /revisions/);
assert.deepEqual(run('HEAD..HEAD').rules, []);
const alpha = root + 'resources/ArchivedItems.java',
    beta = root + 'extra/A.java';
const body =
    'class A {\n void route(){ if (x instanceof CurrentVersions y) y.use(); }\n void skip(){ search(); }\n}';
const before = tree(revision, { [alpha]: body });
const after = tree(before, {
    [alpha]: body.replace(/if .*;/, 'String s = "SearchStore"; /* MetadataPatch */'),
    [beta]: 'class A {}',
    'notes.md': 'hello',
});
const result = run(before + '..' + after);
assert.equal(result.outside, 1);
assert.deepEqual(
    result.rules.map((r) => r.id),
    ['D2', 'D6', 'D8', 'D13', 'D18', 'D19']
);
assert(result.reasons.some((r) => r.match === 'rest-uses-visible' && r.kind === 'caller'));
assert(result.reasons.some((r) => r.match === 'CurrentVersions' && r.side === 'before'));
assert.deepEqual(result.warnings, ['No owner: ' + beta]);
const moved = tree(before, { [alpha]: null, [beta]: body });
const move = run(before + '..' + moved);
assert.equal(move.files.length, 2);
assert(move.rules.some((r) => r.id === 'D18'));
assert(move.warnings.includes('No owner: ' + beta));
const broken = run(before + '..' + tree(before, { [alpha]: 'class Broken {', [bindings.rest.tests[0]]: null }));
assert(broken.warnings.some((w) => w.includes('Parse error')));
assert(broken.warnings.includes('Test absent at head: ' + bindings.rest.tests[0]));
const file = join(dir, 'test.json');
copyFileSync(join(here, audit.target), join(dir, audit.target));
function invalid(edit, pattern) {
    const d = JSON.parse(readFileSync(join(here, 'hub.decorator.json')));
    edit(d);
    writeFileSync(file, JSON.stringify(d));
    assert.throws(() => load(file), pattern);
}
invalid((d) => d['applies-to'].pop(), /each node/);
invalid((d) => delete d.data.bindings.rest.tests, /tests/);
invalid((d) => (d.target = ['../wrong.json']), /sibling/);
invalid((d) => (d.data['architecture-sha256'] = '0'.repeat(64)), /digest/);
invalid((d) => (d.unexpected = true), /additional/);
console.log(
    'Verified profile, anchors, base schema, digest, Git inputs, old references, comment and string exclusions, callers, rename, warnings and parser failure.'
);
