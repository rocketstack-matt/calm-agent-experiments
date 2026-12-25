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

    const link = (id: string, source: string, destination: string) => ({
        'unique-id': id,
        'relationship-type': { connects: { source: { node: source }, destination: { node: destination } } },
    });
    const draw = (view: string, relationships: object[]) =>
        projectLayers({
            query: new URLSearchParams({ view }),
            body: { document: { nodes: [node('user', 'actor'), node('a', 'service'), node('b', 'service')], relationships } },
        }).graph.edges;

    it.each(['layered', 'application'])('combines parallel edges but not opposite ones, %s view', (view) => {
        const edges = draw(view, [link('z', 'a', 'b'), link('back', 'b', 'a'), link('y', 'a', 'b'), link('z', 'a', 'b')]);
        expect(edges).toEqual([
            { id: 'e0', source: 'b', target: 'a', tags: ['Serving'], calm: ['z', 'y'] },
            { id: 'e1', source: 'a', target: 'b', tags: ['Serving'], calm: ['back'] },
        ]);
    });

    it('combines edges of one kind that come from different CALM relationship types', () => {
        const interaction = { 'unique-id': 'i', 'relationship-type': { interacts: { actor: 'user', nodes: ['a'] } } };
        expect(draw('layered', [interaction, link('c', 'user', 'a')])).toMatchObject([{ source: 'a', target: 'user', calm: ['i', 'c'] }]);
    });

    it('keeps different kinds apart', () => {
        const parts = (type: string) => ({ 'unique-id': type, 'relationship-type': { [type]: { container: 'a', nodes: ['b'] } } });
        expect(draw('layered', [parts('composed-of'), parts('deployed-in')])).toMatchObject([
            { source: 'a', target: 'b', tags: ['Assignment'], calm: ['deployed-in'] },
            { source: 'a', target: 'b', tags: ['Composition'], calm: ['composed-of'] },
        ]);
    });

    it.each(['layered', 'application'])('starts another edge after 32 relationship IDs, %s view', (view) => {
        const ids = Array.from({ length: 65 }, (_, i) => `r${i}`);
        // The repeat of r0 must not reappear in a later batch
        const edges = draw(view, [...ids, 'r0'].map((id) => link(id, 'a', 'b')));
        expect(edges.map((e) => e.calm)).toEqual([ids.slice(0, 32), ids.slice(32, 64), ids.slice(64)]);
        expect(new Set(edges.map((e) => e.id)).size).toBe(3);
    });

    it('still adds IDs to a drawn line when the edge limit is reached', () => {
        const nodes = Array.from({ length: 46 }, (_, i) => node(`n${i}`, 'service'));
        const pairs = nodes.flatMap((a) => nodes.filter((b) => b !== a).map((b) => [a['unique-id'], b['unique-id']]));
        const relationships = [...pairs.map(([a, b], i) => link(`r${i}`, a, b)), link('late', ...(pairs[0] as [string, string]))];
        const { edges } = projectLayers({ query: new URLSearchParams(), body: { document: { nodes, relationships } } }).graph;
        expect(edges).toHaveLength(2000);
        expect(edges[0].calm).toEqual(['r0', 'late']);
    });

    it('refuses an unknown view', () => {
        expect(() => project('view=other')).toThrow('Unknown view');
    });
});
