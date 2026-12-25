import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge } from './layers-matched-repairs/tools/judge.mjs';

const read = file => JSON.parse(readFileSync(file));
const cases = { public: read('layers.spec.json').cases, ...read('holdouts.json') };
for (const stage of ['R', 'S']) {
    const runs = read(`${stage}-results.json`);
    assert.equal(new Set(runs.map(r => r.run)).size, 8);
    for (const arm of ['index', 'calm']) assert.equal(runs.filter(r => r.arm === arm).length, 4);
    for (const run of runs) {
        const { replies, matches } = read(`graded/${run.run}/answers.json`);
        assert.deepEqual(run.matches, matches);
        for (const section of stage === 'R' ? ['public', 'unseen'] : ['public', 'unseen', 'next']) {
            for (const [name, test] of Object.entries(cases[section])) {
                const key = section === 'public' ? name : `${section}-${name}`;
                const reply = replies[key];
                assert(reply.valid && reply.status === 200);
                const { nodes, groups = [], edges = [] } = reply.data.graph;
                const ids = new Map([...nodes, ...groups].map(n => [n.id, n.calm?.length === 1 ? n.calm[0] : null]));
                for (const element of test.expect.elements ?? []) assert([...ids.values()].includes(element));
                if (section !== 'next') {
                    assert.deepEqual(judge(test, reply), [], `${run.run}: ${key}`);
                    continue;
                }
                const sorted = rows => rows.map(r => JSON.stringify(r)).sort();
                const actual = edges.map(e => [e.tags.filter(t => ['Access', 'Serving', 'Assignment', 'Composition'].includes(t)).join(','), ids.get(e.source), ids.get(e.target), e.calm]);
                const wanted = test.expect.edges.map(e => [e.type, e.source, e.target, e.relationship]);
                assert.deepEqual(sorted(actual), sorted(wanted), `${run.run}: ${key}`);
                if (test.expect.group) {
                    const { parent, child } = test.expect.group;
                    const group = groups.find(g => ids.get(g.id) === parent);
                    assert(group && nodes.some(n => n.group === group.id && ids.get(n.id) === child));
                    assert(edges.some(e => e.source === group.id));
                }
            }
            assert.equal(matches[section], Object.keys(cases[section]).length);
        }
    }
}
