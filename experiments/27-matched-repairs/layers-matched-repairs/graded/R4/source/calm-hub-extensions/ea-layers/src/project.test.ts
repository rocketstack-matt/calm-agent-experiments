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

    it('refuses an unknown view', () => {
        expect(() => project('view=other')).toThrow('Unknown view');
    });
});
