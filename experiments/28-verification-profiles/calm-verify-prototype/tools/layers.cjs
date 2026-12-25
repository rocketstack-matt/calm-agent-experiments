const packet = require('./packet.cjs');
const { load } = require('../runner.cjs');
const src = (name) => load(__dirname + '/../../' + name + '.json');
const base = src('lens-policy/layers.spec');
const { unseen, next } = src('semrepair/holdouts');
const types = ['Serving', 'Composition', 'Assignment', 'Access'];
const subject = 'proxy-to-ea-layers';
const prefixed = (prefix, rows) =>
    Object.fromEntries(Object.entries(rows).map(([id, t]) => [prefix + id, t]));
const all = {
    ...base.cases,
    ...prefixed('unseen-', unseen),
    ...prefixed('next-', next),
};
for (const [key, tests] of Object.entries({
    layers: base.cases,
    meaning: all,
    batching: prefixed('next-', next),
})) {
    const cases = Object.fromEntries(
        Object.entries(tests).map(([id, t]) => [
            id,
            {
                subject,
                given: { ...t.given, types },
                expect: {
                    ...t.expect,
                    ...(key === 'batching' && { batches: true }),
                },
            },
        ])
    );
    const clauses = {
        ...base.clauses,
        ...(key === 'batching' && {
            batches:
                'Merge only parallel arrows of one kind. Keep source order and split after 32 identities.',
        }),
    };
    packet(
        key,
        'projection/v1',
        src('lens-policy/hub.architecture'),
        ['ea-layers'],
        [subject],
        clauses,
        cases,
        subject
    );
}
