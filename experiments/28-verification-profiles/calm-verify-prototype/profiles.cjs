const assert = require('node:assert/strict');
const equal = require('node:util').isDeepStrictEqual;
const sorted = (rows) =>
    rows
        .map((row) => JSON.stringify(row))
        .sort()
        .map((row) => JSON.parse(row));
const text = (v) => typeof v === 'string' && v.length > 0;
const list = (v) => Array.isArray(v) && v.length > 0 && v.every(text);
function exact(keys, required, optional = []) {
    assert(
        required.every((key) => Object.hasOwn(keys, key)) &&
            Object.keys(keys).every((key) =>
                [...required, ...optional].includes(key)
            ),
        `Expected ${required}; optional ${optional}`
    );
}
function compare(expected, actual) {
    return equal(actual, expected)
        ? []
        : [
              `Expected ${JSON.stringify(expected)}, observed ${JSON.stringify(actual)}`,
          ];
}

// A missing observation differs from a complete scan that found no declarations.
function boundary({ expect }, row) {
    exact(expect, ['under']);
    const dir = expect.under;
    assert(
        text(dir) &&
            dir.endsWith('/') &&
            !dir.startsWith('/') &&
            !dir.split('/').includes('..')
    );
    if (!row) return;
    const paths = row.paths;
    return list(paths) &&
        paths.every(
            (p) =>
                p.startsWith(dir) &&
                !p.includes('\\') &&
                !p.split('/').includes('..')
        )
        ? []
        : [`Expected origins under ${dir}, observed ${JSON.stringify(paths)}`];
}

function sharedOwner({ expect }, row) {
    exact(expect, ['sameOwner']);
    const roles = expect.sameOwner;
    assert(
        list(roles) && new Set(roles).size === roles.length && roles.length >= 2
    );
    if (!row) return;
    const paths = roles.map((k) => row.owners?.[k]);
    return paths.every((p) => list(p) && p.length === 1 && equal(p, paths[0]))
        ? []
        : [
              `Expected one common owner for ${roles.join(', ')}, observed ${JSON.stringify(row.owners)}`,
          ];
}

function projection({ expect, given }, row, validLens) {
    exact(expect, ['edges'], ['visible', 'elements', 'group', 'batches']);
    assert(list(given.types) && Array.isArray(expect.edges));
    for (const edge of expect.edges) {
        exact(edge, ['source', 'target', 'type', 'relationship']);
        assert(
            given.types.includes(edge.type) &&
                text(edge.source) &&
                text(edge.target) &&
                list([edge.relationship].flat())
        );
    }
    for (const key of ['visible', 'elements'])
        if (key in expect) assert(list(expect[key]));
    if (expect.group) exact(expect.group, ['parent', 'child']);
    if ('batches' in expect) assert(typeof expect.batches === 'boolean');
    if (!row) return;
    if (row.status !== 200 || !validLens(row.data))
        return ['Expected HTTP 200 with a valid Hub lens response'];
    const { nodes, groups = [], edges = [] } = row.data.graph;
    const ids = new Map(
        [...nodes, ...groups].map((n) => [
            n.id,
            n.calm?.length === 1 ? n.calm[0] : null,
        ])
    );
    if (
        ids.size !== nodes.length + groups.length ||
        new Set(edges.map((e) => e.id)).size !== edges.length
    )
        return ['Ambiguous drawing identity'];
    const actual = edges.map((e) => {
        const tags = e.tags?.filter((t) => given.types.includes(t)) ?? [];
        return {
            type: tags.length === 1 ? tags[0] : null,
            source: ids.get(e.source),
            target: ids.get(e.target),
            relationship: e.calm,
        };
    });
    if (actual.some((e) => !list(e.relationship)))
        return ['An arrow lost its source relationship identity'];
    // Compare the multiset, not a Set: two occurrences of one ID cannot stand in for two distinct IDs.
    const tuples = (rows) =>
        sorted(
            rows.flatMap((e) =>
                [e.relationship]
                    .flat()
                    .map((id) => [e.type, e.source, e.target, id])
            )
        );
    const issues = compare(tuples(expect.edges), tuples(actual));
    if (expect.batches) {
        const batches = (rows) =>
            sorted(
                rows.map((e) => [
                    e.type,
                    e.source,
                    e.target,
                    [e.relationship].flat(),
                ])
            );
        if (!equal(batches(expect.edges), batches(actual)))
            issues.push('Arrow batches or identity order differ');
    }
    for (const id of expect.visible ?? [])
        if (!nodes.some((n) => ids.get(n.id) === id))
            issues.push(`Missing visible node ${id}`);
    for (const id of expect.elements ?? [])
        if (![...ids.values()].includes(id))
            issues.push(`Missing element ${id}`);
    if (expect.group) {
        const { parent, child } = expect.group;
        const group = groups.find((g) => ids.get(g.id) === parent);
        if (
            !group ||
            !nodes.some(
                (n) => n.group === group.id && ids.get(n.id) === child
            ) ||
            !edges.some((e) => e.source === group.id)
        )
            issues.push(`Expected ${child} inside outgoing group ${parent}`);
    }
    return issues;
}

const profiles = new Map([
    ['boundary/v1', boundary],
    ['shared-owner/v1', sharedOwner],
    ['projection/v1', projection],
]);
module.exports = (profile, test, row, validLens) => {
    assert(profiles.has(profile), 'Unknown profile');
    if (Object.hasOwn(test.expect, 'value')) {
        exact(test.expect, ['value']);
        return row && compare(test.expect.value, row.value);
    }
    return profiles.get(profile)(test, row, validLens);
};
