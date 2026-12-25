import { describe, expect, it } from 'vitest';
import { projectLens } from '../src/project.js';

const document = {
    nodes: [
        { 'unique-id': 'user', 'node-type': 'actor', name: 'User' },
        { 'unique-id': 'shop', 'node-type': 'system', name: 'Shop' },
        { 'unique-id': 'api', 'node-type': 'service', name: 'API' },
        { 'unique-id': 'db', 'node-type': 'database', name: 'DB' },
        { 'unique-id': 'odd', 'node-type': 'mainframe', name: 'Odd' },
    ],
    relationships: [
        { 'unique-id': 'uses', 'relationship-type': { interacts: { actor: 'user', nodes: ['api'] } } },
        { 'unique-id': 'parts', 'relationship-type': { 'composed-of': { container: 'shop', nodes: ['api'] } } },
        { 'unique-id': 'stores', 'relationship-type': { connects: { source: { node: 'api' }, destination: { node: 'db' } } } },
    ],
};
const lens = (view?: string) => projectLens({ hubApi: 0, document }, new URLSearchParams(view ? { view } : {}));

describe('layers lens', () => {
    it('separates business, application and technology', () => {
        const { graph, layout } = lens();
        expect(layout.algorithm).toBe('fixed');
        expect(graph.groups.map((g) => g.label)).toEqual(['Business layer', 'Application layer', 'Technology layer']);
        const layer = Object.fromEntries(graph.nodes.map((n) => [n.id, n.group]));
        expect(layer).toMatchObject({ user: '__layer__Business', api: '__layer__Application', db: '__layer__Technology' });
        expect(graph.nodes.find((n) => n.id === 'odd')!.tags).toContain('Guessed');
        expect(graph.edges.map((e) => [e.source, e.target, e.tags[0]])).toEqual([
            ['api', 'user', 'Serving'], ['shop', 'api', 'Composition'], ['api', 'db', 'Access'],
        ]);
    });

    it('groups composed parts in the application view and leaves out other layers', () => {
        const { graph } = lens('application');
        expect(graph.groups.map((g) => g.id)).toEqual(['shop']);
        expect(graph.nodes.map((n) => [n.id, n.group])).toEqual([['api', 'shop'], ['odd', undefined]]);
        expect(graph.edges).toEqual([]);
    });

    it('refuses an unknown view', () => {
        expect(() => lens('nope')).toThrow('Unknown view');
    });
});
