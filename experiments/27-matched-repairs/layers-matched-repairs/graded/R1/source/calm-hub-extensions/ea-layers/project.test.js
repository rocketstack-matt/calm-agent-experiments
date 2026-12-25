import test from 'node:test';
import assert from 'node:assert/strict';
import { project } from './project.js';
import { readFile } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
const schema = JSON.parse(await readFile(new URL('../../calm-hub-ui/src/extensions/lens.schema.json', import.meta.url)));
const validate = new Ajv2020({ strict: false }).compile(schema);
const document = { nodes: [['actor', 'actor'], ['system', 'system'], ['app', 'service'], ['db', 'database']].map(([id, type]) => ({ 'unique-id': id, 'node-type': type, name: id })), relationships: [{ 'unique-id': 'composition', 'relationship-type': { 'composed-of': { container: 'system', nodes: ['app'] } } }, { 'unique-id': 'access', 'relationship-type': { connects: { source: { node: 'app' }, destination: { node: 'db' } } } }] };
test('separates business application and technology', () => {
    const graph = project({ document }, new URLSearchParams());
    assert.equal(validate(graph), true, JSON.stringify(validate.errors));
    assert.equal(graph.graph.groups.length, 3);
    assert.equal(graph.graph.nodes.find(n => n.id === 'actor').group, 'layer:business');
    assert.equal(graph.graph.nodes.find(n => n.id === 'app').group, 'layer:application');
    assert.equal(graph.graph.nodes.find(n => n.id === 'db').group, 'layer:technology');
    assert.deepEqual(graph.graph.edges.map(e => [e.source, e.target, e.tags, e.calm]), [
        ['system', 'app', ['Composition'], ['composition']],
        ['db', 'app', ['Serving'], ['access']]
    ]);
    assert.ok(graph.graph.nodes.find(n => n.id === 'db').tags.includes('Technology Service'));
});
test('application view groups composed parts and omits other layers', () => {
    const graph = project({ document }, new URLSearchParams('view=application'));
    assert.equal(validate(graph), true, JSON.stringify(validate.errors));
    assert.deepEqual(graph.graph.nodes.map(n => n.id), ['app']);
    assert.equal(graph.graph.nodes[0].group, 'system');
    assert.equal(graph.graph.groups[0].id, 'system');
    assert.deepEqual(graph.graph.edges, []);
});
test('refuses invalid views', () => assert.throws(() => project({ document }, new URLSearchParams('view=bad'))));

const node = (id, type = 'service') => ({ 'unique-id': id, 'node-type': type, name: 'Shared name' });
const connects = (id, source, target) => ({ 'unique-id': id, 'relationship-type': { connects: { source: { node: source }, destination: { node: target } } } });
const edgeMeaning = graph => graph.edges.map(e => {
    const elements = [...graph.nodes, ...graph.groups];
    return [e.tags[0], elements.find(n => n.id === e.source).calm[0], elements.find(n => n.id === e.target).calm[0], e.calm[0]];
});

for (const view of ['layered', 'application']) {
    test(`${view}: provider serves caller, independently of names and call direction`, () => {
        const nodes = [node('caller'), node('provider')];
        for (const [source, target] of [['caller', 'provider'], ['provider', 'caller']]) {
            const reply = project({ document: { nodes, relationships: [connects('call', source, target)] } }, new URLSearchParams({ view }));
            assert.equal(validate(reply), true, JSON.stringify(validate.errors));
            assert.deepEqual(edgeMeaning(reply.graph), [['Serving', target, source, 'call']]);
        }
        const removed = project({ document: { nodes, relationships: [] } }, new URLSearchParams({ view }));
        assert.deepEqual(removed.graph.edges, []);
        assert.deepEqual(removed.graph.nodes.map(n => n.calm), [['caller'], ['provider']]);
    });

    test(`${view}: Access always targets the data asset`, () => {
        for (const [source, target] of [['service', 'asset'], ['asset', 'service']]) {
            const reply = project({ document: { nodes: [node('service'), node('asset', 'data-asset')], relationships: [connects('read', source, target)] } }, new URLSearchParams({ view }));
            assert.equal(validate(reply), true, JSON.stringify(validate.errors));
            assert.deepEqual(edgeMeaning(reply.graph), [['Access', 'service', 'asset', 'read']]);
            assert.ok(reply.graph.nodes.find(n => n.id === 'asset').tags.includes('Data Object'));
        }
    });

    test(`${view}: omits edges to absent or filtered participants`, () => {
        const reply = project({ document: { nodes: [node('service')], relationships: [connects('missing-source', 'unknown', 'service'), connects('missing-target', 'service', 'unknown'), { 'unique-id': 'unknown-type', 'relationship-type': {} }] } }, new URLSearchParams({ view }));
        assert.deepEqual(reply.graph.edges, []);
    });
}

test('an interaction projects every provider serving the actor and retains relationship identity', () => {
    const document = { nodes: [node('actor', 'actor'), node('first'), node('second')], relationships: [{ 'unique-id': 'interaction', 'relationship-type': { interacts: { actor: 'actor', nodes: ['first', 'missing', 'second'] } } }] };
    const layered = project({ document }, new URLSearchParams());
    assert.equal(validate(layered), true, JSON.stringify(validate.errors));
    assert.deepEqual(edgeMeaning(layered.graph), [['Serving', 'first', 'actor', 'interaction'], ['Serving', 'second', 'actor', 'interaction']]);
    assert.equal(new Set(layered.graph.edges.map(e => e.id)).size, 2);
    const application = project({ document }, new URLSearchParams('view=application'));
    assert.deepEqual(application.graph.edges, []);
    assert.deepEqual(application.graph.nodes.map(n => n.id), ['first', 'second']);
});

test('layered structure uses container-to-child Composition and Assignment for each visible child', () => {
    const document = { nodes: [node('system', 'system'), node('cluster', 'network'), node('first'), node('second')], relationships: [
        { 'unique-id': 'parts', 'relationship-type': { 'composed-of': { container: 'system', nodes: ['first', 'second', 'missing'] } } },
        { 'unique-id': 'deployment', 'relationship-type': { 'deployed-in': { container: 'cluster', nodes: ['first', 'second'] } } }
    ] };
    const reply = project({ document }, new URLSearchParams());
    assert.equal(validate(reply), true, JSON.stringify(validate.errors));
    assert.deepEqual(edgeMeaning(reply.graph), [
        ['Composition', 'system', 'first', 'parts'], ['Composition', 'system', 'second', 'parts'],
        ['Assignment', 'cluster', 'first', 'deployment'], ['Assignment', 'cluster', 'second', 'deployment']
    ]);
});

test('application groups retain incoming and outgoing external connections and nested identities', () => {
    const document = { nodes: [node('bank', 'system'), node('subsystem', 'system'), node('part'), node('outside')], relationships: [
        { 'unique-id': 'outer', 'relationship-type': { 'composed-of': { container: 'bank', nodes: ['subsystem'] } } },
        { 'unique-id': 'inner', 'relationship-type': { 'composed-of': { container: 'subsystem', nodes: ['part'] } } },
        connects('outside-call', 'outside', 'bank'), connects('inside-call', 'subsystem', 'outside'), connects('part-call', 'part', 'outside')
    ] };
    const reply = project({ document }, new URLSearchParams('view=application'));
    assert.equal(validate(reply), true, JSON.stringify(validate.errors));
    assert.deepEqual(edgeMeaning(reply.graph), [['Serving', 'bank', 'outside', 'outside-call'], ['Serving', 'outside', 'subsystem', 'inside-call'], ['Serving', 'outside', 'part', 'part-call']]);
    assert.equal(reply.graph.groups.find(n => n.id === 'subsystem').parent, 'bank');
    assert.equal(reply.graph.nodes.find(n => n.id === 'part').group, 'subsystem');
    assert.deepEqual(reply.graph.groups.map(n => n.calm), [['bank'], ['subsystem']]);
});

test('retains default view, controls, labels and text bounds', () => {
    const document = { nodes: [{ ...node('a'), name: 'x'.repeat(250), description: 'y'.repeat(550) }, node('b')], relationships: [{ ...connects('call', 'a', 'b'), description: 'z'.repeat(550) }] };
    const reply = project({ document }, new URLSearchParams());
    assert.equal(reply.title, 'Architecture layers');
    assert.deepEqual(reply.layout, { algorithm: 'layered', direction: 'down' });
    assert.equal(reply.controls[0].value, 'layered');
    assert.deepEqual(reply.controls[0].items.map(item => item.value), ['layered', 'application']);
    assert.equal(reply.graph.nodes[0].label.length, 200);
    assert.equal(reply.graph.nodes[0].description.length, 500);
    assert.equal(reply.graph.edges[0].label.length, 500);
    assert.deepEqual(project({ document: {} }, new URLSearchParams()).graph.nodes, []);
});
