const fs = require('node:fs');
const { execFileSync: exec } = require('node:child_process');
const path = require('node:path');
const packet = require('./packet.cjs');
const scan = require('./typescript.cjs');
const { sha, encode, evaluate } = require('../runner.cjs');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const head = '0e87812c732d62d93d5d2f9c5a611dce9feef92c',
    parent = 'c2d557553a0131464d35816fe779a106acbfe69f';
const symbol = 'exitBasedOffOfValidationOutcome';
const directories = ['cli/src', 'shared/src'];
const cli = 'cli/src/command-helpers/validate.ts',
    shared = 'shared/src/commands/validate/validate.ts';
const model = {
    $schema: 'https://calm.finos.org/release/1.4/meta/calm.json',
    nodes: [
        ['cli', 'CLI', 'Owns process lifetime and exit codes.'],
        [
            'shared',
            'Shared',
            'Computes validation results for multiple consumers.',
        ],
    ].map(([id, name, description]) => ({
        'unique-id': id,
        'node-type': 'service',
        name,
        description,
    })),
    relationships: [
        {
            'unique-id': 'cli-validates',
            'relationship-type': {
                connects: {
                    source: { node: 'cli' },
                    destination: { node: 'shared' },
                },
            },
        },
    ],
};
const test = (key, given, expect) =>
    packet(
        key,
        'boundary/v1',
        model,
        ['cli', 'shared'],
        ['cli-validates'],
        {
            owner: 'Only the CLI may terminate the process. Shared validation returns a result.',
        },
        { owner: { subject: 'cli-validates', given, expect } }
    );
const policy = test('ownership', { symbol }, { under: 'cli/src/' });
const scratch = fs.mkdtempSync(path.join(root, '../transfer-'));
const read = (base, file) => fs.readFileSync(path.join(base, file), 'utf8');
const save = (base, file, str) => fs.writeFileSync(path.join(base, file), str);
function checkout(rev) {
    const dir = path.join(scratch, rev);
    fs.mkdirSync(dir);
    const archive = exec('git', ['archive', rev, ...directories], {
        maxBuffer: 80e6,
    });
    exec('tar', ['xf', '-', '-C', dir], { input: archive });
    return dir;
}
function receipt(group, id, p, source, paths) {
    const dir = path.join(root, 'receipts', group);
    fs.mkdirSync(dir, { recursive: true });
    const receipt = { source, intent: p.digest, rows: { owner: { paths } } };
    fs.writeFileSync(path.join(dir, id + '.json'), encode(receipt));
    console.log(
        group,
        id,
        evaluate(p, receipt).evaluation.data.status,
        paths.length,
        paths.filter((p) => p.startsWith('shared/'))
    );
}
const before = checkout(parent),
    after = checkout(head);
const variants = { parent: before, destination: after };
const original = read(after, cli);
const body = original.match(
    /export function exitBasedOffOfValidationOutcome[^]*?\n\}/
)[0];
const sharedBody = `import type { ValidationOutcome } from './validation.output.js';\n${body}\n`;
for (const id of [
    'duplicate',
    'relocated',
    'renamed',
    'delegated',
    'aliased',
]) {
    const dir = (variants[id] = path.join(scratch, id));
    fs.cpSync(after, dir, { recursive: true });
    if (id === 'duplicate') save(dir, shared, read(dir, shared) + sharedBody);
    if (id === 'relocated') {
        save(
            dir,
            'cli/src/command-helpers/status.ts',
            `import type { ValidationOutcome } from '@finos/calm-shared';\n${body}\n`
        );
        save(
            dir,
            cli,
            original.replace(
                body,
                `import { ${symbol} } from './status.js';\nexport { ${symbol} };`
            )
        );
    }
    if (id === 'renamed')
        save(
            dir,
            cli,
            original.replaceAll(symbol, 'finishValidation') +
                `\nexport { finishValidation as ${symbol} };\n`
        );
    if (id === 'delegated' || id === 'aliased') {
        const alternate = sharedBody.replace(symbol, 'finishValidation');
        save(
            dir,
            shared,
            read(dir, shared) +
                (id === 'delegated'
                    ? alternate
                    : alternate.replace(
                          'process.exit(',
                          'const finish = process.exit;\n    finish('
                      ))
        );
        save(
            dir,
            cli,
            original.replace(
                'process.exit(outcome.hasErrors || (failOnWarnings && outcome.hasWarnings) ? 1 : 0);',
                'finishValidation(outcome, failOnWarnings);'
            ) + `\nimport { finishValidation } from '@finos/calm-shared';\n`
        );
        save(
            dir,
            'shared/src/index.ts',
            read(dir, 'shared/src/index.ts') +
                `\nexport { finishValidation } from './commands/validate/validate.js';\n`
        );
    }
}
for (const [id, dir] of Object.entries(variants)) {
    const paths = scan(dir, directories)[symbol] ?? [];
    const source = {
        commit: id === 'parent' ? parent : head,
        variant: id,
        cli: sha(read(dir, cli)),
        shared: sha(read(dir, shared)),
    };
    receipt('ownership', id, policy, source, paths);
}
assert.equal(
    sha(fs.readFileSync(path.join(root, 'frozen.sha256'))),
    'bcecf62e791736a89e2e220480318f9786539e048cc61c57dfd8ee75a65fdbe2'
);
console.log(scratch);
module.exports = { test, variants, receipt, directories };
