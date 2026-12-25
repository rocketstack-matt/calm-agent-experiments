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
            ['api', 'db', 'Access'],
            ['shop', 'api', 'Composition'],
        ]);
    });

    it('groups composed parts in the application view', () => {
        const { graph } = project('view=application');
        expect(graph.groups).toMatchObject([{ id: 'shop', tags: ['Application Component'] }]);
        expect(graph.nodes).toMatchObject([{ id: 'api', group: 'shop' }]);
    });

    it('refuses an unknown view', () => {
        expect(() => project('view=other')).toThrow('Unknown view');
    });
});
