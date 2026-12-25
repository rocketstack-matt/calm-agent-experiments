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

    const edgesFor = (view: string, source: string, target: string) => {
        const nodes = [node('svc', 'service'), node('asset', 'data-asset'), node('store', 'database')];
        const call = { 'unique-id': 'r', 'relationship-type': { connects: { source: { node: source }, destination: { node: target } } } };
        const query = new URLSearchParams({ view });
        return projectLayers({ query, body: { document: { nodes, relationships: [call] } } }).graph.edges;
    };

    it.each(['layered', 'application'])('points Access at the data asset in either order in the %s view', (view) => {
        const access = [{ source: 'svc', target: 'asset', tags: ['Access'], calm: ['r'] }];
        expect(edgesFor(view, 'svc', 'asset')).toMatchObject(access);
        expect(edgesFor(view, 'asset', 'svc')).toMatchObject(access);
    });

    it('shows a database as serving its caller', () => {
        expect(edgesFor('layered', 'svc', 'store')).toMatchObject([{ source: 'store', target: 'svc', tags: ['Serving'], calm: ['r'] }]);
    });

    it('refuses an unknown view', () => {
        expect(() => project('view=other')).toThrow('Unknown view');
    });
});
