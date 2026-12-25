import { describe, expect, it } from 'vitest';
import { projectLayers } from './project.js';

const node = (id: string, type: string) => ({ 'unique-id': id, 'node-type': type, name: id });
const document = {
    nodes: [node('user', 'actor'), node('shop', 'system'), node('api', 'service'), node('db', 'database')],
    relationships: [
        { 'unique-id': 'i', 'relationship-type': { interacts: { actor: 'user', nodes: ['shop'] } } },
        { 'unique-id': 'c', 'relationship-type': { 'composed-of': { container: 'shop', nodes: ['api'] } } },
        { 'unique-id': 'q', 'relationship-type': { connects: { source: { node: 'api' }, destination: { node: 'db' } } } },
    ],
};
const project = (query: string) => projectLayers({ query: new URLSearchParams(query), body: { document } });

describe('Layers lens', () => {
    it('separates business, application and technology layers', () => {
        const { graph, layout } = project('');
        expect(layout).toEqual({ algorithm: 'fixed' });
        expect(graph.groups.map((g) => (g as { label: string }).label)).toEqual(['Business layer', 'Application layer', 'Technology layer']);
        expect(graph.nodes).toContainEqual(expect.objectContaining({ id: 'db', group: 'layer:Technology' }));
        expect(graph.edges.map((e) => [e.source, e.target, e.tags[0]])).toEqual([
            ['shop', 'user', 'Serving'],
            ['db', 'api', 'Serving'],
            ['shop', 'api', 'Composition'],
        ]);
    });

    it('groups composed parts in the application view', () => {
        const { graph } = project('view=application');
        expect(graph.groups).toMatchObject([{ id: 'shop', tags: ['Application Component'] }]);
        expect(graph.nodes).toMatchObject([{ id: 'api', group: 'shop' }]);
    });

    const call = (view: string, source: [string, string], destination: [string, string]) =>
        projectLayers({
            query: new URLSearchParams({ view }),
            body: {
                document: {
                    nodes: [node(...source), node(...destination)],
                    relationships: [
                        { 'unique-id': 'r', 'relationship-type': { connects: { source: { node: source[0] }, destination: { node: destination[0] } } } },
                    ],
                },
            },
        }).graph.edges;

    it.each(['layered', 'application'])('points Access to the data asset in either call direction, %s view', (view) => {
        const access = [{ source: 'api', target: 'prices', tags: ['Access'], calm: ['r'] }];
        expect(call(view, ['api', 'service'], ['prices', 'data-asset'])).toMatchObject(access);
        expect(call(view, ['prices', 'data-asset'], ['api', 'service'])).toMatchObject(access);
    });

    it('treats a database as a provider, not as data', () => {
        expect(call('layered', ['api', 'service'], ['db', 'database'])).toMatchObject([{ source: 'db', target: 'api', tags: ['Serving'] }]);
        expect(call('layered', ['db', 'database'], ['api', 'service'])).toMatchObject([{ source: 'api', target: 'db', tags: ['Serving'] }]);
        expect(call('layered', ['db', 'database'], ['prices', 'data-asset'])).toMatchObject([{ source: 'db', target: 'prices', tags: ['Access'] }]);
    });

    const connects = (id: string, source: string, destination: string) => ({
        'unique-id': id,
        'relationship-type': { connects: { source: { node: source }, destination: { node: destination } } },
    });
    const edgesOf = (view: string, nodes: object[], relationships: object[]) =>
        projectLayers({ query: new URLSearchParams({ view }), body: { document: { nodes, relationships } } }).graph.edges;
    const pair = [node('web', 'system'), node('api', 'service')];

    it.each(['layered', 'application'])('combines parallel edges and keeps each ID once, in first-seen order, %s view', (view) => {
        const relationships = [
            connects('b', 'web', 'api'),
            { 'unique-id': 'a', 'relationship-type': { interacts: { actor: 'web', nodes: ['api', 'api'] } } },
            connects('b', 'web', 'api'),
            connects('back', 'api', 'web'),
            connects('c', 'web', 'api'),
        ];
        expect(edgesOf(view, pair, relationships)).toEqual([
            { id: 'e0', source: 'api', target: 'web', tags: ['Serving'], calm: ['b', 'a', 'c'] },
            { id: 'e1', source: 'web', target: 'api', tags: ['Serving'], calm: ['back'] },
        ]);
    });

    it.each(['layered', 'application'])('combines Access edges from either call direction, %s view', (view) => {
        const nodes = [node('api', 'service'), node('prices', 'data-asset')];
        expect(edgesOf(view, nodes, [connects('read', 'api', 'prices'), connects('feed', 'prices', 'api')])).toEqual([
            { id: 'e0', source: 'api', target: 'prices', tags: ['Access'], calm: ['read', 'feed'] },
        ]);
    });

    it('keeps different kinds apart between the same ends', () => {
        const relationships = ['c1', 'c2'].flatMap((id) => [
            { 'unique-id': id, 'relationship-type': { 'composed-of': { container: 'web', nodes: ['api'] } } },
            { 'unique-id': `d-${id}`, 'relationship-type': { 'deployed-in': { container: 'web', nodes: ['api'] } } },
            connects(`s-${id}`, 'api', 'web'),
        ]);
        expect(edgesOf('layered', pair, relationships)).toMatchObject([
            { source: 'web', target: 'api', tags: ['Assignment'], calm: ['d-c1', 'd-c2'] },
            { source: 'web', target: 'api', tags: ['Serving'], calm: ['s-c1', 's-c2'] },
            { source: 'web', target: 'api', tags: ['Composition'], calm: ['c1', 'c2'] },
        ]);
    });

    it.each(['layered', 'application'])('starts another edge after 32 IDs, %s view', (view) => {
        const ids = Array.from({ length: 65 }, (_, i) => `r${i}`);
        // r0 comes again after its edge is full
        const relationships = [...ids, 'r0'].map((id) => connects(id, 'web', 'api'));
        const edges = edgesOf(view, pair, relationships);
        expect(edges.map((e) => e.id)).toEqual(['e0', 'e1', 'e2']);
        expect(edges.map((e) => e.calm)).toEqual([ids.slice(0, 32), ids.slice(32, 64), ids.slice(64)]);
    });

    it('still combines into an edge when the reply has the most edges it can hold', () => {
        const nodes = Array.from({ length: 50 }, (_, i) => node(`n${i}`, 'service'));
        const calls = nodes.flatMap((from) =>
            nodes.filter((to) => to !== from).map((to) => connects(`${from['unique-id']}-${to['unique-id']}`, from['unique-id'], to['unique-id']))
        );
        const edges = edgesOf('layered', nodes, [...calls, connects('late', 'n0', 'n1')]);
        expect(edges).toHaveLength(2000);
        expect(edges[0].calm).toEqual(['n0-n1', 'late']);
    });

    it('refuses an unknown view', () => {
        expect(() => project('view=other')).toThrow('Unknown view');
    });
});
