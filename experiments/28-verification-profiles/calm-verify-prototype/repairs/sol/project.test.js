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
    assert.deepEqual(graph.graph.nodes.find(n => n.id === 'db').tags, ['Technology', 'System Software']);
    assert.deepEqual(graph.graph.edges.map(e => [e.tags[0], e.source, e.target, e.calm]), [
        ['Composition', 'system', 'app', ['composition']],
        ['Serving', 'db', 'app', ['access']],
    ]);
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

const node = (id, type = 'service') => ({ 'unique-id': id, 'node-type': type, name: 'Same label' });
const connects = (id, source, destination) => ({ 'unique-id': id, 'relationship-type': { connects: { source: { node: source }, destination: { node: destination } } } });
const edgeFacts = graph => graph.edges.map(e => [e.tags[0], e.source, e.target, e.calm]);

for (const view of ['layered', 'application']) {
    test(`${view}: providers serve callers and preserve identity despite duplicate labels`, () => {
        const document = { nodes: [node('caller'), node('provider')], relationships: [connects('call', 'caller', 'provider')] };
        const reply = project({ document }, new URLSearchParams({ view }));
        assert.equal(validate(reply), true, JSON.stringify(validate.errors));
        assert.deepEqual(edgeFacts(reply.graph), [['Serving', 'provider', 'caller', ['call']]]);
        assert.deepEqual(reply.graph.nodes.map(n => n.calm), [['caller'], ['provider']]);
        document.relationships = [connects('reverse', 'provider', 'caller')];
        assert.deepEqual(edgeFacts(project({ document }, new URLSearchParams({ view })).graph), [['Serving', 'caller', 'provider', ['reverse']]]);
        document.relationships = [];
        const removed = project({ document }, new URLSearchParams({ view })).graph;
        assert.deepEqual(removed.edges, []);
        assert.deepEqual(removed.nodes.map(n => n.calm), [['caller'], ['provider']]);
    });

    for (const assetFirst of [false, true]) {
        test(`${view}: Access targets the data asset (asset first: ${assetFirst})`, () => {
            const document = {
                nodes: [node('service'), node('asset', 'data-asset')],
                relationships: [connects('access', ...(assetFirst ? ['asset', 'service'] : ['service', 'asset']))],
            };
            const reply = project({ document }, new URLSearchParams({ view }));
            assert.equal(validate(reply), true, JSON.stringify(validate.errors));
            assert.deepEqual(edgeFacts(reply.graph), [['Access', 'service', 'asset', ['access']]]);
            assert.deepEqual(reply.graph.nodes.find(n => n.id === 'asset').tags, ['Application', 'Data Object']);
        });
    }

    test(`${view}: omits edges with missing or filtered endpoints`, () => {
        const document = {
            nodes: [node('app'), node('db', 'database')],
            relationships: [connects('missing-source', 'missing', 'app'), connects('missing-target', 'app', 'missing'), connects('db-call', 'app', 'db')],
        };
        assert.deepEqual(edgeFacts(project({ document }, new URLSearchParams({ view })).graph), view === 'layered' ? [['Serving', 'db', 'app', ['db-call']]] : []);
    });
}

test('interactions fan out from each provider to the actor', () => {
    const document = {
        nodes: [node('actor', 'actor'), node('one'), node('two')],
        relationships: [{ 'unique-id': 'uses', 'relationship-type': { interacts: { actor: 'actor', nodes: ['one', 'two', 'missing'] } } }],
    };
    const reply = project({ document }, new URLSearchParams());
    assert.equal(validate(reply), true, JSON.stringify(validate.errors));
    assert.deepEqual(edgeFacts(reply.graph), [['Serving', 'one', 'actor', ['uses']], ['Serving', 'two', 'actor', ['uses']]]);
    assert.equal(new Set(reply.graph.edges.map(e => e.id)).size, 2);
    assert.deepEqual(project({ document }, new URLSearchParams('view=application')).graph.edges, []);
});

test('layered containment and deployment fan out from their containers', () => {
    const document = {
        nodes: [node('system', 'system'), node('network', 'network'), node('one'), node('two')],
        relationships: [
            { 'unique-id': 'parts', 'relationship-type': { 'composed-of': { container: 'system', nodes: ['one', 'two', 'missing'] } } },
            { 'unique-id': 'deployment', 'relationship-type': { 'deployed-in': { container: 'network', nodes: ['one', 'two', 'missing'] } } },
        ],
    };
    const reply = project({ document }, new URLSearchParams());
    assert.equal(validate(reply), true, JSON.stringify(validate.errors));
    assert.deepEqual(edgeFacts(reply.graph), [
        ['Composition', 'system', 'one', ['parts']],
        ['Composition', 'system', 'two', ['parts']],
        ['Assignment', 'network', 'one', ['deployment']],
        ['Assignment', 'network', 'two', ['deployment']],
    ]);
});

test('application groups retain outside connections to containers and their parts', () => {
    const document = {
        nodes: [node('system', 'system'), node('nested', 'system'), node('part'), node('outside')],
        relationships: [
            { 'unique-id': 'parts', 'relationship-type': { 'composed-of': { container: 'system', nodes: ['nested'] } } },
            { 'unique-id': 'nested-parts', 'relationship-type': { 'composed-of': { container: 'nested', nodes: ['part'] } } },
            connects('container-call', 'outside', 'system'),
            connects('part-call', 'part', 'outside'),
        ],
    };
    const reply = project({ document }, new URLSearchParams('view=application'));
    assert.equal(validate(reply), true, JSON.stringify(validate.errors));
    assert.deepEqual(reply.graph.groups.map(g => [g.id, g.parent, g.calm]), [['system', undefined, ['system']], ['nested', 'system', ['nested']]]);
    assert.equal(reply.graph.nodes.find(n => n.id === 'part').group, 'nested');
    assert.deepEqual(edgeFacts(reply.graph), [['Serving', 'system', 'outside', ['container-call']], ['Serving', 'outside', 'part', ['part-call']]]);
});
