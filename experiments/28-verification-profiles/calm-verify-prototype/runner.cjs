const assert = require('node:assert/strict');
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { join, dirname } = require('node:path');
const { parseArgs, isDeepStrictEqual: equal } = require('node:util');
const Ajv = require('ajv/dist/2020').default;
const judge = require('./profiles.cjs');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const encode = (value) => JSON.stringify(value, null, 2) + '\n';
const load = (path) => JSON.parse(readFileSync(path));
const ajv = new Ajv({ strict: false });
require('ajv-formats')(ajv);
const schemas = {};
for (const name of [
    'decorators-1.3',
    'decorators',
    'core',
    'control',
    'control-requirement',
    'interface',
    'flow',
    'units',
    'verification',
    'change-intent.decorator.standard',
    'control-evaluation.decorator.standard',
    'v2-blocks.schema',
    'v2-lens.schema',
]) {
    const schema = load(join(__dirname, 'schemas', name + '.json'));
    ajv.addSchema(schema);
    schemas[name] = schema.$id;
}
function validate(id, obj) {
    assert(ajv.validate(id, obj), `${id}: ${ajv.errorsText()}`);
}
const uid = (x) => x['unique-id'];
const index = (items) => {
    const map = new Map(items.map((o) => [uid(o), o]));
    assert.equal(map.size, items.length, 'Ambiguous architecture identities');
    return map;
};
function resolve(path) {
    const bytes = readFileSync(path),
        intent = JSON.parse(bytes),
        d = intent.data;
    validate(schemas['change-intent.decorator.standard'], intent);
    assert.deepEqual(intent.target, ['architecture.json']);
    assert.equal(d.spec.uri, 'spec.json');
    assert.deepEqual(
        d.requires,
        [],
        'This prototype cannot establish prerequisites'
    );
    const archBytes = readFileSync(join(dirname(path), 'architecture.json'));
    const specBytes = readFileSync(join(dirname(path), 'spec.json'));
    assert.equal(sha(archBytes), d['baseline-sha256'], 'Architecture changed');
    assert.equal(sha(specBytes), d.spec.sha256, 'Specification changed');
    const model = JSON.parse(archBytes),
        spec = JSON.parse(specBytes);
    validate(schemas.core, model);
    assert.equal(spec.id, d.spec.id);
    assert.deepEqual(
        d.spec.clauses,
        Object.keys(spec.clauses).map((k) => '#/clauses/' + k)
    );
    const nodes = index(model.nodes),
        links = index(model.relationships);
    index([...model.nodes, ...model.relationships, ...d.add]);
    assert(
        d.modify.every((id) => nodes.has(id)) &&
            d.preserve.every((id) => links.has(id)),
        'Invalid scope'
    );
    assert.deepEqual(
        intent['applies-to'].toSorted(),
        [...d.modify, ...d.preserve].sort()
    );
    const selected = [...d.preserve.map((id) => links.get(id)), ...d.add];
    for (const link of selected) {
        const c = link['relationship-type'].connects;
        assert(
            c && (!d.add.includes(link) || d.modify.includes(c.source.node)),
            'Invalid connection'
        );
        for (const end of [c.source, c.destination]) {
            assert(nodes.has(end.node), `Unknown endpoint ${end.node}`);
            for (const id of end.interfaces ?? [])
                assert(
                    nodes.get(end.node).interfaces?.some((i) => uid(i) === id),
                    `Unknown interface ${id}`
                );
        }
    }
    const key = d.verify.control;
    const matches = [model, ...model.nodes, ...model.relationships].filter(
        (x) => Object.hasOwn(x.controls ?? {}, key)
    );
    assert.equal(matches.length, 1, 'Expected one control');
    const owner = uid(matches[0]);
    assert(
        !owner || intent['applies-to'].includes(owner),
        'Control out of scope'
    );
    const rules = matches[0].controls[key].requirements;
    assert.equal(rules.length, 1, 'Expected one requirement');
    const rule = rules[0],
        config = rule.config;
    assert.equal(rule['requirement-url'], schemas.verification);
    validate(schemas.verification, config);
    assert.equal(config['examples-sha256'], d.spec.sha256);
    const cases = Object.entries(spec.cases);
    assert(
        cases.some(([, t]) =>
            equal(d.verify, { control: key, given: t.given, expect: t.expect })
        ),
        'Worked example not in policy'
    );
    for (const [id, t] of cases) {
        assert(
            id &&
                t.given &&
                t.expect &&
                (d.modify.includes(t.subject) ||
                    selected.some((x) => uid(x) === t.subject)),
            `Invalid subject for ${id}`
        );
        judge(config.profile, t);
    }
    const control = {
        'unique-id': key,
        'control-id': config['control-id'],
        'requirement-url': schemas.verification,
        ...(owner && { 'attached-to': owner }),
    };
    return {
        intent,
        control,
        profile: config.profile,
        cases,
        digest: sha(bytes),
        archBytes,
    };
}
function evaluate(policy, observation) {
    const { control, intent, profile, cases, digest } = policy;
    const problems = [];
    const unavailable =
        observation?.intent !== digest ||
        !observation.source ||
        !observation.rows;
    const checks = cases.map(([check, t]) => {
        const row =
            !unavailable &&
            Object.hasOwn(observation.rows, check) &&
            observation.rows[check];
        const missing =
            !row ||
            row.unavailable ||
            (Object.hasOwn(t.expect, 'value') &&
                !Object.hasOwn(row, 'value')) ||
            ('under' in t.expect && !Array.isArray(row.paths)) ||
            ('sameOwner' in t.expect &&
                !t.expect.sameOwner.every((k) =>
                    Array.isArray(row.owners?.[k])
                )) ||
            ('edges' in t.expect && !Number.isInteger(row.status));
        const messages = missing
            ? [
                  unavailable
                      ? 'Missing evidence or different intent'
                      : `No observation for ${check}`,
              ]
            : judge(profile, t, row, ajv.getSchema(schemas['v2-lens.schema']));
        const cause = missing ? 'evidence-not-available' : 'assertion-failed';
        for (const description of messages)
            problems.push({ subject: t.subject, check, description, cause });
        return {
            check,
            subject: t.subject,
            outcome: messages.length ? cause : 'passed',
        };
    });
    const status = problems.length ? 'not-met' : 'met';
    const report = {
        profile,
        intent: digest,
        architecture: intent.data['baseline-sha256'],
        spec: intent.data.spec.sha256,
        observation,
        checks,
    };
    const hash = sha(encode(report));
    const evaluation = {
        $schema: schemas['control-evaluation.decorator.standard'],
        'unique-id': uid(control) + '-' + hash.slice(0, 16),
        type: 'control-evaluation',
        'target-type': ['architecture'],
        target: intent.target,
        'applies-to': intent['applies-to'],
        data: {
            control,
            status,
            'evaluated-at': new Date().toISOString(),
            engine: {
                name: 'verify-prototype',
                version: '0.1.0',
                'policy-sha256': digest,
            },
            'report-uri': 'report.json',
            'report-sha256': hash,
            ...(problems.length && { findings: problems }),
        },
    };
    validate(evaluation.$schema, evaluation);
    validate(schemas.decorators + '#/defs/decorator', evaluation);
    return { evaluation, report };
}
function save(dir, policy, result) {
    mkdirSync(dir, { recursive: true });
    for (const [name, data] of [
        ['architecture', policy.archBytes],
        ['report', encode(result.report)],
        ['evaluation', encode(result.evaluation)],
    ])
        writeFileSync(join(dir, name + '.json'), data, { flag: 'wx' });
}
module.exports = { resolve, evaluate, save, sha, encode, load };
if (require.main === module) {
    try {
        const { values: v, positionals } = parseArgs({
            allowPositionals: true,
            options: {
                intent: { type: 'string' },
                evidence: { type: 'string' },
                output: { type: 'string' },
            },
        });
        assert(
            positionals.join(' ') === 'verify' &&
                v.intent &&
                v.evidence &&
                v.output,
            'verify --intent FILE --evidence FILE --output NEW_DIR'
        );
        const policy = resolve(v.intent);
        let evidence = null;
        try {
            evidence = load(v.evidence);
        } catch (e) {
            if (e.code !== 'ENOENT' && !(e instanceof SyntaxError)) throw e;
        }
        const result = evaluate(policy, evidence);
        save(v.output, policy, result);
        const { status, findings = [] } = result.evaluation.data;
        console.log(
            policy.profile,
            status,
            result.report.checks.filter((c) => c.outcome === 'passed').length +
                '/' +
                policy.cases.length
        );
        for (const f of findings)
            console.log(
                `${f.subject} / ${f.check}: ${f.cause}: ${f.description}`
            );
        process.exitCode = findings.length ? 1 : 0;
    } catch (e) {
        console.error(e.message);
        process.exitCode = 2;
    }
}
