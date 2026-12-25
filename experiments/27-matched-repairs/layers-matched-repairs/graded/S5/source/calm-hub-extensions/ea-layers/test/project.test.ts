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
            ['api', 'user', 'Serving'], ['shop', 'api', 'Composition'], ['db', 'api', 'Serving'],
        ]);
    });

    it('groups composed parts in the application view and leaves out other layers', () => {
        const { graph } = lens('application');
        expect(graph.groups.map((g) => g.id)).toEqual(['shop']);
        expect(graph.nodes.map((n) => [n.id, n.group])).toEqual([['api', 'shop'], ['odd', undefined]]);
        expect(graph.edges).toEqual([]);
    });

    describe.each(['layered', 'application'])('connections in the %s view', (view) => {
        const edges = (types: [string, string], source: string, destination: string) =>
            projectLens({
                hubApi: 0,
                document: {
                    nodes: [{ 'unique-id': 'a', 'node-type': types[0] }, { 'unique-id': 'b', 'node-type': types[1] }],
                    relationships: [{
                        'unique-id': 'link',
                        'relationship-type': { connects: { source: { node: source }, destination: { node: destination } } },
                    }],
                },
            }, new URLSearchParams({ view })).graph.edges.map((e) => [e.source, e.target, e.tags[0], ...e.calm]);

        it('points access at the data asset in either input order', () => {
            expect(edges(['service', 'data-asset'], 'a', 'b')).toEqual([['a', 'b', 'Access', 'link']]);
            expect(edges(['service', 'data-asset'], 'b', 'a')).toEqual([['a', 'b', 'Access', 'link']]);
        });

        it('keeps the input direction between two data assets', () => {
            expect(edges(['data-asset', 'data-asset'], 'b', 'a')).toEqual([['b', 'a', 'Access', 'link']]);
        });
    });

    describe.each(['layered', 'application'])('parallel edges in the %s view', (view) => {
        const connects = (id: string, source: string, destination: string, description?: string) => ({
            'unique-id': id,
            ...(description && { description }),
            'relationship-type': { connects: { source: { node: source }, destination: { node: destination } } },
        });
        const edges = (relationships: unknown[]) =>
            projectLens({
                hubApi: 0,
                document: {
                    nodes: [{ 'unique-id': 'a', 'node-type': 'service' }, { 'unique-id': 'b', 'node-type': 'service' }],
                    relationships,
                },
            }, new URLSearchParams({ view })).graph.edges;

        it('combines them, keeps the first presentation and each distinct ID in order', () => {
            expect(edges([
                connects('second', 'a', 'b', 'First label'),
                connects('first', 'a', 'b', 'Later label'),
                connects('second', 'a', 'b'),
                { 'unique-id': 'person', 'relationship-type': { interacts: { actor: 'a', nodes: ['b', 'b'] } } },
            ])).toEqual([{
                id: 'edge-0', source: 'b', target: 'a', label: 'First label', tags: ['Serving'],
                calm: ['second', 'first', 'person'],
            }]);
        });

        it('keeps opposite arrows and different kinds apart', () => {
            const result = edges([
                connects('forward', 'a', 'b'),
                connects('back', 'b', 'a'),
                { 'unique-id': 'parts', 'relationship-type': { 'composed-of': { container: 'b', nodes: ['a'] } } },
                { 'unique-id': 'runs', 'relationship-type': { 'deployed-in': { container: 'b', nodes: ['a'] } } },
            ]).map((e) => [e.source, e.target, e.tags[0], ...e.calm]);
            expect(result).toEqual([
                ['b', 'a', 'Serving', 'forward'],
                ['a', 'b', 'Serving', 'back'],
                // The application view draws the composition as a group.
                ...(view === 'layered' ? [['b', 'a', 'Composition', 'parts']] : []),
                ['b', 'a', 'Assignment', 'runs'],
            ]);
        });

        it('starts another edge after each 32 IDs', () => {
            const ids = Array.from({ length: 65 }, (_, i) => `r${i}`);
            const relationships = ids.map((id) => connects(id, 'a', 'b', `Label ${id}`));
            const result = edges([...relationships, relationships[0], relationships[40]]);
            expect(result.map((e) => e.calm)).toEqual([ids.slice(0, 32), ids.slice(32, 64), ids.slice(64)]);
            expect(result.map((e) => e.id)).toEqual(['edge-0', 'edge-1', 'edge-2']);
            expect(result.map((e) => e.label)).toEqual(['Label r0', 'Label r0', 'Label r0']);
        });
    });

    it('draws a database as serving its caller', () => {
        const graph = projectLens({
            hubApi: 0,
            document: {
                nodes: [{ 'unique-id': 'api', 'node-type': 'service' }, { 'unique-id': 'db', 'node-type': 'database' }],
                relationships: [{
                    'unique-id': 'query',
                    'relationship-type': { connects: { source: { node: 'api' }, destination: { node: 'db' } } },
                }],
            },
        }, new URLSearchParams()).graph;
        expect(graph.edges.map((e) => [e.source, e.target, e.tags[0], ...e.calm])).toEqual([['db', 'api', 'Serving', 'query']]);
    });

    it('refuses an unknown view', () => {
        expect(() => lens('nope')).toThrow('Unknown view');
    });
});
