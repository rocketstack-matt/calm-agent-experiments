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
    assert.deepEqual(arrows(graph), [['Composition', 'system', 'app', 'composition'], ['Serving', 'db', 'app', 'access']]);
});
const arrows = reply => reply.graph.edges.map(e => [e.tags[0], e.source, e.target, e.calm[0]]);
test('application view groups composed parts and omits other layers', () => {
    const graph = project({ document }, new URLSearchParams('view=application'));
    assert.equal(validate(graph), true, JSON.stringify(validate.errors));
    assert.deepEqual(graph.graph.nodes.map(n => n.id), ['app']);
    assert.equal(graph.graph.nodes[0].group, 'system');
    assert.equal(graph.graph.groups[0].id, 'system');
});
for (const view of ['layered', 'application']) test(`${view} view points Serving to the caller and Access to the data asset`, () => {
    const nodes = [['quote', 'service'], ['rates', 'service'], ['prices', 'data-asset']].map(([id, type]) => ({ 'unique-id': id, 'node-type': type }));
    const connects = (id, source, destination) => ({ 'unique-id': id, 'relationship-type': { connects: { source: { node: source }, destination: { node: destination } } } });
    const relationships = [connects('call', 'quote', 'rates'), connects('read', 'quote', 'prices'), connects('reversed', 'prices', 'quote')];
    const graph = project({ document: { nodes, relationships } }, new URLSearchParams({ view }));
    assert.equal(validate(graph), true, JSON.stringify(validate.errors));
    assert.deepEqual(arrows(graph), [['Serving', 'rates', 'quote', 'call'], ['Access', 'quote', 'prices', 'read'], ['Access', 'quote', 'prices', 'reversed']]);
    assert.ok(graph.graph.nodes.find(n => n.id === 'prices').tags.includes('Data Object'));
});
test('every provider in an interaction serves the actor', () => {
    const relationships = [{ 'unique-id': 'use', 'relationship-type': { interacts: { actor: 'actor', nodes: ['app', 'db'] } } }];
    const graph = project({ document: { ...document, relationships } }, new URLSearchParams());
    assert.deepEqual(arrows(graph), [['Serving', 'app', 'actor', 'use'], ['Serving', 'db', 'actor', 'use']]);
    assert.ok(!graph.graph.nodes.find(n => n.id === 'db').tags.includes('Data Object'));
});
test('deployment is an Assignment from the container', () => {
    const relationships = [{ 'unique-id': 'place', 'relationship-type': { 'deployed-in': { container: 'system', nodes: ['app'] } } }];
    const graph = project({ document: { ...document, relationships } }, new URLSearchParams());
    assert.deepEqual(arrows(graph), [['Assignment', 'system', 'app', 'place']]);
});
test('application view keeps the outside connections of a group', () => {
    const relationships = [document.relationships[0], { 'unique-id': 'use', 'relationship-type': { interacts: { actor: 'actor', nodes: ['system'] } } }, { 'unique-id': 'call', 'relationship-type': { connects: { source: { node: 'other' }, destination: { node: 'system' } } } }];
    const nodes = [...document.nodes, { 'unique-id': 'other', 'node-type': 'service' }];
    const graph = project({ document: { nodes, relationships } }, new URLSearchParams('view=application'));
    assert.deepEqual(arrows(graph), [['Serving', 'system', 'other', 'call']]);
});
test('refuses invalid views', () => assert.throws(() => project({ document }, new URLSearchParams('view=bad'))));
