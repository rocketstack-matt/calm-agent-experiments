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

    describe.each(['layered', 'application'])('parallel connections in the %s view', (view) => {
        const link = (id: string, source = 'a', destination = 'b', description?: string) => ({
            'unique-id': id,
            ...(description && { description }),
            'relationship-type': { connects: { source: { node: source }, destination: { node: destination } } },
        });
        const edges = (relationships: object[]) =>
            projectLens({
                hubApi: 0,
                document: {
                    nodes: [{ 'unique-id': 'a', 'node-type': 'service' }, { 'unique-id': 'b', 'node-type': 'service' }],
                    relationships,
                },
            }, new URLSearchParams({ view })).graph.edges;
        const ids = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => `r${from + i}`);

        it('combines them, keeps the first presentation and lists each id once in first-seen order', () => {
            expect(edges([
                link('second', 'a', 'b', 'First label'),
                link('first', 'a', 'b', 'Other label'),
                link('second'),
            ])).toEqual([
                { id: 'edge-0', source: 'b', target: 'a', label: 'First label', tags: ['Serving'], calm: ['second', 'first'] },
            ]);
        });

        it('does not take a label from a later relationship', () => {
            expect(edges([link('r0'), link('r1', 'a', 'b', 'Later')])[0]).not.toHaveProperty('label');
        });

        it('keeps opposite directions and different kinds apart', () => {
            const composed = { 'unique-id': 'parts', 'relationship-type': { 'deployed-in': { container: 'b', nodes: ['a'] } } };
            expect(edges([link('there'), link('back', 'b', 'a'), composed]).map((e) => [e.source, e.target, e.tags[0], e.calm]))
                .toEqual([
                    ['b', 'a', 'Serving', ['there']],
                    ['a', 'b', 'Serving', ['back']],
                    ['b', 'a', 'Assignment', ['parts']],
                ]);
        });

        it('starts another arrow after 32 ids', () => {
            const relationships = [...ids(0, 32), 'r0', ...ids(32, 65), 'r40'].map((id) => link(id));
            const result = edges([...relationships, link('back', 'b', 'a')]);
            expect(result.map((e) => e.calm)).toEqual([ids(0, 32), ids(32, 64), ids(64, 65), ['back']]);
            expect(result.map((e) => e.id)).toEqual(['edge-0', 'edge-1', 'edge-2', 'edge-3']);
            expect(result.slice(0, 3).map((e) => [e.source, e.target, e.tags])).toEqual(Array(3).fill(['b', 'a', ['Serving']]));
        });

        it('applies the size limit to the combined arrows', () => {
            expect(edges(Array.from({ length: 2001 }, () => link('same')))).toHaveLength(1);
        });
    });

    it('refuses an unknown view', () => {
        expect(() => lens('nope')).toThrow('Unknown view');
    });
});
