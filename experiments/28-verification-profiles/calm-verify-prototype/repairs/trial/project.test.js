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
    assert.deepEqual(graph.graph.edges[0].tags, ['Access']);
});
test('application view groups composed parts and omits other layers', () => {
    const graph = project({ document }, new URLSearchParams('view=application'));
    assert.equal(validate(graph), true, JSON.stringify(validate.errors));
    assert.deepEqual(graph.graph.nodes.map(n => n.id), ['app']);
    assert.equal(graph.graph.nodes[0].group, 'system');
    assert.equal(graph.graph.groups[0].id, 'system');
});
test('refuses invalid views', () => assert.throws(() => project({ document }, new URLSearchParams('view=bad'))));
