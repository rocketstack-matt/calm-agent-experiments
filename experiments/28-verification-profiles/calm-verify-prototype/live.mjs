import { observe } from './tools/observe.mjs';
import kit from './calm.cjs';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
process.chdir(import.meta.dirname);
const policy = kit.resolve('cases/meaning/intent.json');
const out = mkdtempSync('live-');
for (const name of ['trial', 'haiku', 'sonnet', 'sol']) {
    const observed = await observe('repairs/' + name, policy);
    assert.deepEqual(observed, kit.load('receipts/meaning/' + name + '.json'));
    const result = kit.evaluate(policy, observed);
    kit.save(out + '/' + name, policy, result);
    const count = (prefix) =>
        result.report.checks.filter(
            (c) => c.outcome === 'passed' && c.check.startsWith(prefix)
        ).length;
    console.log(
        name,
        count('') - count('unseen-') - count('next-') + '/16 public',
        count('unseen-') + '/12 withheld',
        count('next-') + '/11 additional meaning only'
    );
}
console.log('Fresh evaluations in ' + out);
