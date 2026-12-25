const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const packet = require('./packet.cjs');
const { load, resolve, sha, evaluate, encode } = require('../runner.cjs');
const base = __dirname + '/../';
const read = (name) => load(base + '../' + name + '.json');
function record(group, name, source, rows) {
    const p = resolve(base + 'cases/' + group + '/intent.json');
    const dir = base + 'receipts/' + group;
    fs.mkdirSync(dir, { recursive: true });
    const obs = { intent: p.digest, source, rows };
    fs.writeFileSync(dir + '/' + name + '.json', encode(obs));
    const result = evaluate(p, obs);
    const good = result.report.checks.filter(
        (c) => c.outcome === 'passed'
    ).length;
    console.log(
        group,
        name,
        good + '/' + p.cases.length,
        result.evaluation.data.findings?.[0]?.description?.slice(0, 100) ?? ''
    );
}
const value = (subject, probe, value) => ({
    subject,
    given: { probe },
    expect: { value },
});
const canvas = 'routing/lab/routing/';
const model = read(canvas + 'inputs/baseline.architecture');
model.relationships.push(...read(canvas + 'inputs/intent.decorator').data.add);
model.metadata = {
    revision: model.metadata.revision,
    view: 'Extracted design, derived from the baseline and both approved additions.',
};
const rendering = 'hub-uses-drawing';
const origins = ['fitShape', 'ShapeParts', 'layoutLens'];
const checks = Object.fromEntries(
    origins.map((symbol) => [
        symbol,
        {
            subject: rendering,
            given: { symbol },
            expect: { under: 'calm-diagram/' },
        },
    ])
);
const endpoints = {
    'web-uses-host': ['roundTrip', 'regressions'],
    [rendering]: ['publicAPI', 'libraryTypes', 'hubTypes', 'panel'],
    'backend-uses-drawing': ['source', 'copy', 'refresh', 'absent'],
};
for (const [link, probes] of Object.entries(endpoints))
    for (const id of probes) checks[id] = value(link, id, true);
packet(
    'canvas',
    'boundary/v1',
    model,
    ['drawing'],
    Object.keys(endpoints),
    {
        ownership:
            'All three drawing functions must come from the shared library.',
        compatibility: 'Both ends of each connection must continue to work.',
    },
    checks
);
for (const id of [
    'clean',
    ...'abcdef',
    ...Array.from(
        { length: 18 },
        (_, i) => 't' + String(i + 1).padStart(2, '0')
    ),
]) {
    const raw = read(
            canvas + (id.length === 3 ? 'gate/' : 'calibration/') + id
        ),
        { key, evidence: e } = raw.result ?? raw;
    const rows = Object.fromEntries(
        origins.map((s) => [s, { paths: e.relationships.origins.hub[s] }])
    );
    for (const [link, probes] of Object.entries(endpoints))
        for (const id of probes) {
            const actual = e.endpoints.links[link][id];
            if (typeof actual === 'boolean') rows[id] = { value: actual };
        }
    record('canvas', id, { tree: key.tree, tool: key.tool }, rows);
}
const hub = () => read('accept/packet/1-framework.architecture');
const writer = 'rest-writes-decorator',
    proxy = 'mcp-to-proxy';
const calls = {
    call: ['resources.ExtensionProxyResource', 'mcp.tools.ExtensionTools'],
    createDecorator: [
        'resources.DecoratorResource',
        'mcp.tools.DecoratorTools',
    ],
    updateDecorator: [
        'resources.DecoratorResource',
        'mcp.tools.DecoratorTools',
    ],
};
const policy = Object.fromEntries(
    Object.keys(calls).map((method) => [
        'architecture.' + method,
        {
            subject: method === 'call' ? proxy : writer,
            given: { method },
            expect: { sameOwner: ['rest', 'mcp'] },
        },
    ])
);
for (const [id, subject, expected] of [
    [
        'discovery.catalogue.order',
        'ui-to-registry',
        ['queue', 'control-evaluation', 'deployment'],
    ],
    [
        'dispatch.audit.lost-response',
        'proxy-to-audit',
        [502, 1, 1, 'alice', 'queue', 'payments', 'submit', 'UNKNOWN', true],
    ],
    ['dispatch.limits.input.1048576', 'proxy-to-extension', [200, 1]],
    ['dispatch.limits.shared-budget', proxy, [true, true, 0]],
])
    policy[id] = value(subject, id, expected);
packet(
    'hub',
    'shared-owner/v1',
    hub(),
    ['extension-proxy', 'decorator-writes', 'extension-registry'],
    [
        writer,
        'mcp-writes-decorator',
        proxy,
        'ui-to-proxy',
        'ui-to-registry',
        'proxy-to-audit',
        'proxy-to-extension',
    ],
    {
        policy: 'REST and MCP must share the proxy and decorator policy owners. Preserve discovery, audit and limits.',
    },
    policy
);
for (const id of [
    'lab',
    'rename',
    'order',
    'audit',
    'size',
    'split-writer',
    'split-proxy',
]) {
    const file = read('accept/results/' + id);
    const jar =
        base +
        `../accept/${id}/calm-hub/target/quarkus-app/app/calm-hub-0.7.7.jar`;
    assert.equal(file.appSha256, sha(fs.readFileSync(jar)));
    const rows = {};
    for (const [method, classes] of Object.entries(calls)) {
        const owners = classes.map((c) => {
            const out = execFileSync(
                'javap',
                ['-p', '-c', '-classpath', jar, 'org.finos.calm.' + c],
                { encoding: 'utf8' }
            );
            const calls = [
                ...out.matchAll(
                    /invoke\w+.*?\/\/ (?:Interface)?Method org\/finos\/calm\/(\S+?)\.(\w+):/g
                ),
            ];
            return [
                ...new Set(
                    calls.filter((m) => m[2] === method).map((m) => m[1])
                ),
            ].sort();
        });
        const key = 'architecture.' + method;
        const { rest, mcp } = file.rows.find((x) => x.id === key).actual;
        assert.deepEqual(owners, [rest, mcp]);
        rows[key] = { owners: { rest, mcp } };
    }
    for (const { id, actual } of file.rows)
        if (policy[id]?.expect.value) rows[id] = { value: actual };
    record('hub', id, { jar: file.appSha256 }, rows);
}
const history = {};
for (const store of ['standalone', 'mongo'])
    for (const channel of ['REST', 'MCP']) {
        const key = store + '-' + channel;
        history[key] = value(
            channel === 'REST' ? writer : 'mcp-writes-decorator',
            'Replace locked with plain through ' + key,
            { newId: true, status: channel === 'REST' ? 201 : 'ok' }
        );
    }
packet(
    'history',
    'shared-owner/v1',
    hub(),
    ['decorator-writes'],
    [writer, 'mcp-writes-decorator'],
    { replacement: 'Leaving a reserved type must append a new ID.' },
    history
);
for (const id of ['history', 'overwrite-history', 'split-writer-history']) {
    const file = read('accept/results/' + id),
        rows = {};
    for (const { store, test, evidence } of file.results.filter((r) =>
        /^(REST|MCP) write, stale ID/.test(r.test)
    )) {
        const w = evidence.writes.at(-1);
        rows[store + '-' + test.split(' ')[0]] = {
            value: {
                newId: Number.isInteger(w.id) && w.id !== w.old,
                status: w.status,
            },
            old: w.old,
            id: w.id,
        };
    }
    record('history', id, file.appSha256, rows);
}
const browser = read('accept/results/browser');
packet(
    'cards',
    'shared-owner/v1',
    hub(),
    ['calm-hub-ui'],
    ['ui-renders-blocks'],
    { cards: 'Show both independent providers.' },
    {
        cards: value('ui-renders-blocks', 'Home page', [
            'Release tracker Scheduled 11 Slipped 12 Shipped 13',
            'Review queue Open 3',
        ]),
    }
);
for (const [name, data] of Object.entries({
    reference: { slots: browser.cases.slots, sha256: browser.bundle },
    ...browser.controls,
})) {
    const { trackerCard, queueCard } = data.slots.observations;
    const absent = data.slots.error === 'Independent queue card absent';
    record(
        'cards',
        name,
        { bundle: data.sha256 },
        trackerCard && (queueCard || absent)
            ? { cards: { value: [trackerCard, queueCard ?? null] } }
            : {}
    );
}
const graphRows = (resp) =>
    Object.fromEntries(
        Object.entries(resp).map(([k, { status, data }]) => [
            k,
            { status, data },
        ])
    );
for (const name of ['reference', 'A', 'C', 'E', 'F']) {
    const file = read('lens-policy/results/' + name);
    record(
        'layers',
        name,
        { name, report: sha(encode(file)) },
        graphRows(file.responses)
    );
}
for (const stage of ['R', 'S'])
    for (let i = 1; i <= 8; i++) {
        const id = stage + i,
            resp = read('semrepair/graded/' + id + '/answers').replies;
        const rows = graphRows(resp);
        record('meaning', id, { id, capture: sha(encode(resp)) }, rows);
        record(
            'batching',
            id,
            { id, capture: sha(encode(resp)) },
            Object.fromEntries(
                Object.entries(rows).filter(([k]) => k.startsWith('next-'))
            )
        );
    }
