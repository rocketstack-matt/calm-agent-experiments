const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { resolve, sha, encode } = require('../runner.cjs');
module.exports = function packet(
    key,
    profile,
    model,
    modify,
    preserve,
    clauses,
    cases,
    owner
) {
    const base = join(__dirname, '../cases', key);
    mkdirSync(base, { recursive: true });
    const write = (name, value) => {
        const body = encode(value);
        writeFileSync(join(base, name + '.json'), body);
        return sha(body);
    };
    const id = key + '/1',
        hash = write('spec', { id, clauses, cases });
    const scope = owner
        ? model.relationships.find((r) => r['unique-id'] === owner)
        : model;
    const description = Object.values(clauses)[0];
    scope.controls = {
        [key]: {
            description,
            requirements: [
                {
                    'requirement-url':
                        'https://example.org/verification/v1/requirement.json',
                    config: {
                        'control-id': key.toUpperCase(),
                        name: key,
                        description,
                        profile,
                        examples: 'spec.json',
                        'examples-sha256': hash,
                    },
                },
            ],
        },
    };
    const baseline = write('architecture', model);
    const { given, expect } = Object.values(cases)[0];
    write('intent', {
        $schema:
            'https://calm.finos.org/standards/change-intent/1.0/change-intent.decorator.standard.json',
        'unique-id': key + '-check',
        type: 'change-intent',
        'target-type': ['architecture'],
        target: ['architecture.json'],
        'applies-to': [...modify, ...preserve],
        data: {
            'baseline-sha256': baseline,
            spec: {
                id,
                uri: 'spec.json',
                sha256: hash,
                clauses: Object.keys(clauses).map((k) => '#/clauses/' + k),
            },
            intent: 'maintain',
            environment: 'isolated',
            modify,
            preserve,
            add: [],
            requires: [],
            verify: { control: key, given, expect },
        },
    });
    return resolve(join(base, 'intent.json'));
};
