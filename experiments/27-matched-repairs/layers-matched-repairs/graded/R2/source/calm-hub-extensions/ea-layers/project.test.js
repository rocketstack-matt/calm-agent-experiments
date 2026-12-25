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
    assert.deepEqual(graph.graph.edges.map(e => [e.tags[0], e.source, e.target]), [
        ['Composition', 'system', 'app'],
        ['Serving', 'db', 'app'],
    ]);
});
test('application view groups composed parts and omits other layers', () => {
    const graph = project({ document }, new URLSearchParams('view=application'));
    assert.equal(validate(graph), true, JSON.stringify(validate.errors));
    assert.deepEqual(graph.graph.nodes.map(n => n.id), ['app']);
    assert.equal(graph.graph.nodes[0].group, 'system');
    assert.equal(graph.graph.groups[0].id, 'system');
});
test('refuses invalid views', () => assert.throws(() => project({ document }, new URLSearchParams('view=bad'))));

const node = (id, type = 'service') => ({ 'unique-id': id, 'node-type': type, name: 'Same name' });
const relationship = (id, type) => ({ 'unique-id': id, 'relationship-type': type });
const connects = (id, source, destination) => relationship(id, { connects: { source: { node: source }, destination: { node: destination } } });
const meanings = graph => {
    const elements = new Map([...graph.nodes, ...graph.groups].map(n => [n.id, n.calm]));
    return graph.edges.map(e => [e.tags[0], elements.get(e.source), elements.get(e.target), e.calm]);
};

for (const view of ['layered', 'application']) {
    test(`${view}: providers serve callers and data assets receive Access in either order`, () => {
        const document = {
            nodes: [node('caller'), node('provider'), node('asset', 'data-asset')],
            relationships: [
                connects('call', 'caller', 'provider'),
                connects('reverse-call', 'provider', 'caller'),
                connects('read', 'caller', 'asset'),
                connects('asset-first', 'asset', 'provider'),
                connects('parallel-call', 'caller', 'provider'),
            ],
        };
        const reply = project({ document }, new URLSearchParams({ view }));
        assert.equal(validate(reply), true, JSON.stringify(validate.errors));
        assert.deepEqual(meanings(reply.graph), [
            ['Serving', ['provider'], ['caller'], ['call']],
            ['Serving', ['caller'], ['provider'], ['reverse-call']],
            ['Access', ['caller'], ['asset'], ['read']],
            ['Access', ['provider'], ['asset'], ['asset-first']],
            ['Serving', ['provider'], ['caller'], ['parallel-call']],
        ]);
        assert.equal(new Set(reply.graph.edges.map(e => e.id)).size, 5);
        assert.deepEqual(reply.graph.nodes.find(n => n.calm[0] === 'asset').tags, ['Application', 'Data Object']);

        const removed = project({ document: { ...document, relationships: [] } }, new URLSearchParams({ view }));
        assert.deepEqual(removed.graph.edges, []);
        assert.deepEqual(removed.graph.nodes.map(n => n.calm), [['caller'], ['provider'], ['asset']]);
    });

    test(`${view}: ignores missing endpoints and unknown relationships`, () => {
        const document = {
            nodes: [node('present')],
            relationships: [
                connects('missing-provider', 'present', 'absent'),
                connects('missing-caller', 'absent', 'present'),
                relationship('unknown', { custom: { source: 'present', target: 'present' } }),
            ],
        };
        const reply = project({ document }, new URLSearchParams({ view }));
        assert.equal(validate(reply), true, JSON.stringify(validate.errors));
        assert.deepEqual(reply.graph.edges, []);
    });
}

test('each interaction participant serves the actor, retaining relationship identity', () => {
    const document = {
        nodes: [node('actor', 'actor'), node('first'), node('second')],
        relationships: [relationship('uses', { interacts: { actor: 'actor', nodes: ['first', 'missing', 'second'] } })],
    };
    const reply = project({ document }, new URLSearchParams());
    assert.equal(validate(reply), true, JSON.stringify(validate.errors));
    assert.deepEqual(meanings(reply.graph), [
        ['Serving', ['first'], ['actor'], ['uses']],
        ['Serving', ['second'], ['actor'], ['uses']],
    ]);
    const application = project({ document }, new URLSearchParams('view=application'));
    assert.deepEqual(application.graph.edges, []);
    assert.deepEqual(application.graph.nodes.map(n => n.id), ['first', 'second']);
});

test('layered structure points from containers to each visible child', () => {
    const document = {
        nodes: [node('system', 'system'), node('cluster', 'network'), node('first'), node('second')],
        relationships: [
            relationship('contains', { 'composed-of': { container: 'system', nodes: ['first', 'missing', 'second'] } }),
            relationship('deploys', { 'deployed-in': { container: 'cluster', nodes: ['first', 'second', 'missing'] } }),
            relationship('missing-container', { 'deployed-in': { container: 'missing', nodes: ['first'] } }),
        ],
    };
    const reply = project({ document }, new URLSearchParams());
    assert.equal(validate(reply), true, JSON.stringify(validate.errors));
    assert.deepEqual(meanings(reply.graph), [
        ['Composition', ['system'], ['first'], ['contains']],
        ['Composition', ['system'], ['second'], ['contains']],
        ['Assignment', ['cluster'], ['first'], ['deploys']],
        ['Assignment', ['cluster'], ['second'], ['deploys']],
    ]);
});

test('application groups retain incoming and outgoing outside connections and CALM identities', () => {
    const document = {
        nodes: [node('bank', 'system'), node('desk', 'system'), node('rates'), node('quote')],
        relationships: [
            relationship('bank-parts', { 'composed-of': { container: 'bank', nodes: ['desk'] } }),
            relationship('desk-parts', { 'composed-of': { container: 'desk', nodes: ['rates'] } }),
            connects('outside-call', 'quote', 'bank'),
            connects('outgoing-call', 'desk', 'quote'),
            connects('child-call', 'quote', 'rates'),
        ],
    };
    const reply = project({ document }, new URLSearchParams('view=application'));
    assert.equal(validate(reply), true, JSON.stringify(validate.errors));
    assert.equal(reply.graph.groups.find(g => g.calm[0] === 'desk').parent, 'bank');
    assert.equal(reply.graph.nodes.find(n => n.calm[0] === 'rates').group, 'desk');
    assert.deepEqual(meanings(reply.graph), [
        ['Serving', ['bank'], ['quote'], ['outside-call']],
        ['Serving', ['quote'], ['desk'], ['outgoing-call']],
        ['Serving', ['rates'], ['quote'], ['child-call']],
    ]);
});
