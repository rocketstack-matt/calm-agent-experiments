import { sandbox } from './fixtures.mjs';
import { load, git } from './context.mjs';
import { join, basename } from 'node:path';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const file = (name) => join(import.meta.dirname, name);
const json = (name) => JSON.parse(readFileSync(file(name + '.json')));
const tmp = sandbox(),
    pin = load().data.revision;
const cp =
    'calm-hub/target/classes:calm-hub/target/quarkus-app/lib/main/*:calm-hub/target/quarkus-app/lib/boot/*';
const samples = json('fresh');
const results = [];
for (const [i, change] of [{ ...samples[3], after: samples[3].before }, ...samples].entries()) {
    const src = git('cat-file', 'blob', pin + ':' + change.path);
    const dir = join(tmp, String(i)),
        path = join(dir, basename(change.path));
    mkdirSync(dir);
    assert.equal(src.split(change.before).length, 2);
    writeFileSync(
        path,
        src.replace(change.before, () => change.after)
    );
    const probe = i === 0 || i === 4;
    execFileSync('javac', [
        '-proc:none',
        '--release',
        '21',
        '-cp',
        cp,
        '-d',
        dir,
        path,
        ...(probe ? [file('VariantProbe.java')] : []),
    ]);
    const result = { id: i ? 'F' + String(i).padStart(2, '0') : 'base', compiled: true };
    if (probe) {
        const lookup = execFileSync('java', ['-cp', dir + ':' + cp, 'VariantProbe'], {
            encoding: 'utf8',
        })
            .trim()
            .split('\n');
        assert.deepEqual(lookup, ['null:v1', i === 0 ? 'team:v1' : 'team:null']);
        result.lookup = lookup;
    }
    results.push(result);
    console.log(result);
}
if (process.argv.includes('--record'))
    writeFileSync(file('probe.json'), JSON.stringify(results, null, 2) + '\n');
else assert.deepEqual(results, json('probe'));
