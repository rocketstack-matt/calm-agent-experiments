import { describe, it, expect } from 'vitest';
import { project } from './project.js';
import type { HubContext } from '../../common/server.js';
import Ajv2020 from 'ajv/dist/2020.js';
import { readFileSync } from 'node:fs';
const validate = new Ajv2020({ strict: false }).compile(JSON.parse(readFileSync(new URL('../../../calm-hub/src/main/resources/extensions/lens.schema.json', import.meta.url), 'utf8')));
const context: HubContext = { hubApi: 0, document: { nodes: [
    { 'unique-id': 'user', 'node-type': 'actor', name: 'User' }, { 'unique-id': 'system', 'node-type': 'system', name: 'System' },
    { 'unique-id': 'api', 'node-type': 'service', name: 'API' }, { 'unique-id': 'db', 'node-type': 'database', name: 'Database' },
], relationships: [
    { 'unique-id': 'composition', 'relationship-type': { 'composed-of': { container: 'system', nodes: ['api'] } } },
    { 'unique-id': 'read', 'relationship-type': { connects: { source: { node: 'api' }, destination: { node: 'db' } } } },
] } };
describe('Layers projection', () => {
    it('separates business, application and technology with the supplied notation tags', () => {
        const result = project(context, new URLSearchParams());
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.nodes.find(node => node.id === 'user')?.group).toBe('layer:Business');
        expect(result.graph.nodes.find(node => node.id === 'api')?.group).toBe('layer:Application');
        expect(result.graph.nodes.find(node => node.id === 'db')?.group).toBe('layer:Technology');
        expect(result.graph.nodes.find(node => node.id === 'db')?.tags).toEqual(['Technology', 'Technology Service']);
        expect(result.graph.edges).toEqual([
            expect.objectContaining({ source: 'system', target: 'api', tags: ['Composition'], calm: ['composition'] }),
            expect.objectContaining({ source: 'db', target: 'api', tags: ['Serving'], calm: ['read'] }),
        ]);
    });
    it('shows application cooperation and groups composed parts', () => {
        const result = project(context, new URLSearchParams({ view: 'application' }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.nodes.map(node => node.id)).toEqual(['api']);
        expect(result.graph.groups).toEqual([expect.objectContaining({ id: 'component:system', calm: ['system'] })]);
        expect(result.graph.nodes.find(node => node.id === 'api')?.group).toBe('component:system');
        expect(result.graph.edges).toEqual([]);
    });
    it('refuses an unsupported view', () => expect(() => project(context, new URLSearchParams({ view: 'unsafe' }))).toThrow());
    it.each(['layered', 'application'])('keeps empty documents valid in %s view', view => {
        const result = project({ hubApi: 0, document: {} }, new URLSearchParams({ view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.nodes).toEqual([]);
        expect(result.graph.edges).toEqual([]);
        expect(result.controls[0].value).toBe(view);
    });
    it.each(['layered', 'application'])('does not project dangling endpoints in %s view', view => {
        const missing: HubContext = { hubApi: 0, document: { ...context.document, nodes: [] } };
        expect(project(missing, new URLSearchParams({ view })).graph.edges).toEqual([]);
    });
    it.each(['layered', 'application'])('does not confuse generated group IDs with CALM identities in %s view', view => {
        const document = structuredClone(context.document);
        const collision = view === 'layered' ? 'layer:Application' : 'component:system';
        document.nodes!.push({ 'unique-id': collision, 'node-type': 'service', name: 'API' });
        document.relationships!.push({ 'unique-id': 'outside', 'relationship-type': { connects: { source: { node: collision }, destination: { node: 'system' } } } });
        const result = project({ hubApi: 0, document }, new URLSearchParams({ view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        const elements = [...result.graph.nodes, ...result.graph.groups];
        expect(new Set(elements.map(element => element.id)).size).toBe(elements.length);
        const edge = result.graph.edges.find(edge => edge.calm[0] === 'outside')!;
        expect(elements.find(element => element.id === edge.source)?.calm).toEqual(['system']);
        expect(elements.find(element => element.id === edge.target)?.calm).toEqual([collision]);
    });
    it('reuses component groups for multiple compositions and retains connections in both directions', () => {
        const document = structuredClone(context.document);
        document.nodes!.push({ 'unique-id': 'peer', 'node-type': 'service' });
        document.relationships!.push(
            { 'unique-id': 'more-parts', 'relationship-type': { 'composed-of': { container: 'system', nodes: ['peer'] } } },
            { 'unique-id': 'outgoing', 'relationship-type': { connects: { source: { node: 'system' }, destination: { node: 'peer' } } } },
            { 'unique-id': 'incoming', 'relationship-type': { connects: { source: { node: 'peer' }, destination: { node: 'system' } } } },
        );
        const result = project({ hubApi: 0, document }, new URLSearchParams({ view: 'application' }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.groups).toHaveLength(1);
        expect(result.graph.nodes.every(node => node.group === 'component:system')).toBe(true);
        expect(result.graph.edges).toEqual([
            expect.objectContaining({ source: 'peer', target: 'component:system', calm: ['outgoing'] }),
            expect.objectContaining({ source: 'component:system', target: 'peer', calm: ['incoming'] }),
        ]);
    });
});

describe('Parallel Layers edges', () => {
    const nodes = [
        { 'unique-id': 'a', 'node-type': 'service' },
        { 'unique-id': 'b', 'node-type': 'service' },
    ];
    const connects = (id: string, source = 'a', target = 'b') => ({
        'unique-id': id, description: `Label ${id}`,
        'relationship-type': { connects: { source: { node: source }, destination: { node: target } } },
    });

    it.each(['layered', 'application'])('merges non-adjacent parallels, preserving presentation and direction in %s', view => {
        const input: HubContext = { hubApi: 0, document: { nodes, relationships: [
            connects('first'), connects('reverse', 'b', 'a'), connects('second'),
        ] } };
        const before = structuredClone(input);
        const result = project(input, new URLSearchParams({ view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges).toEqual([
            { id: 'first:0', source: 'b', target: 'a', label: 'Label first', tags: ['Serving'], calm: ['first', 'second'] },
            { id: 'reverse:0', source: 'a', target: 'b', label: 'Label reverse', tags: ['Serving'], calm: ['reverse'] },
        ]);
        expect(input).toEqual(before);
        expect(project(input, new URLSearchParams({ view }))).toEqual(result);
    });

    it.each(['layered', 'application'])('merges Access after direction normalization in %s', view => {
        const input: HubContext = { hubApi: 0, document: {
            nodes: [nodes[0], { 'unique-id': 'b', 'node-type': 'data-asset' }],
            relationships: [connects('read'), connects('write', 'b', 'a')],
        } };
        const result = project(input, new URLSearchParams({ view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges).toEqual([
            { id: 'read:0', source: 'a', target: 'b', label: 'Label read', tags: ['Access'], calm: ['read', 'write'] },
        ]);
    });

    it.each(['layered', 'application'])('deduplicates fan-out IDs and combines the same projected kind in %s', view => {
        const input: HubContext = { hubApi: 0, document: { nodes, relationships: [
            { 'unique-id': 'interaction', 'relationship-type': { interacts: { actor: 'a', nodes: ['b', 'b'] } } },
            connects('connection'),
        ] } };
        const result = project(input, new URLSearchParams({ view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges).toEqual([
            { id: 'interaction:0', source: 'b', target: 'a', label: '', tags: ['Serving'], calm: ['interaction', 'connection'] },
        ]);
    });

    it('keeps Composition, Assignment and Serving separate on the same directed endpoints', () => {
        const input: HubContext = { hubApi: 0, document: { nodes, relationships: [
            { 'unique-id': 'contains', 'relationship-type': { 'composed-of': { container: 'a', nodes: ['b', 'b'] } } },
            { 'unique-id': 'also-contains', 'relationship-type': { 'composed-of': { container: 'a', nodes: ['b'] } } },
            { 'unique-id': 'deploys', 'relationship-type': { 'deployed-in': { container: 'a', nodes: ['b'] } } },
            { 'unique-id': 'also-deploys', 'relationship-type': { 'deployed-in': { container: 'a', nodes: ['b'] } } },
            connects('serves', 'b', 'a'),
        ] } };
        const result = project(input, new URLSearchParams());
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges).toEqual([
            { id: 'contains:0', source: 'a', target: 'b', label: '', tags: ['Composition'], calm: ['contains', 'also-contains'] },
            { id: 'deploys:0', source: 'a', target: 'b', label: '', tags: ['Assignment'], calm: ['deploys', 'also-deploys'] },
            { id: 'serves:0', source: 'a', target: 'b', label: 'Label serves', tags: ['Serving'], calm: ['serves'] },
        ]);
    });

    it('merges connections to generated application groups without changing their identities', () => {
        const input: HubContext = { hubApi: 0, document: { nodes: [...nodes, { 'unique-id': 'part', 'node-type': 'service' }], relationships: [
            { 'unique-id': 'contains', 'relationship-type': { 'composed-of': { container: 'a', nodes: ['part'] } } },
            connects('first'), connects('second'), connects('part-call', 'part', 'b'),
        ] } };
        const result = project(input, new URLSearchParams({ view: 'application' }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges).toEqual([
            { id: 'first:0', source: 'b', target: 'component:a', label: 'Label first', tags: ['Serving'], calm: ['first', 'second'] },
            { id: 'part-call:0', source: 'b', target: 'part', label: 'Label part-call', tags: ['Serving'], calm: ['part-call'] },
        ]);
        expect(result.graph.groups[0].calm).toEqual(['a']);
    });

    it.each(['layered', 'application'])('bounds batches and deduplicates IDs across batch boundaries in %s', view => {
        for (const count of [1, 31, 32, 33, 64, 65]) {
            const relationships = Array.from({ length: count }, (_, index) => connects(`r${index}`));
            relationships.splice(Math.min(32, count), 0, connects('r0'));
            relationships.push(connects('r0'), connects(`r${count - 1}`));
            const input: HubContext = { hubApi: 0, document: { nodes, relationships } };
            const before = structuredClone(input);
            const result = project(input, new URLSearchParams({ view }));
            expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
            expect(result.graph.edges).toHaveLength(Math.ceil(count / 32));
            expect(result.graph.edges.flatMap(edge => edge.calm)).toEqual(Array.from({ length: count }, (_, index) => `r${index}`));
            result.graph.edges.forEach((edge, index) => {
                expect(edge).toEqual({
                    id: `r${index * 32}:0`, source: 'b', target: 'a', label: `Label r${index * 32}`, tags: ['Serving'],
                    calm: Array.from({ length: Math.min(32, count - index * 32) }, (_, offset) => `r${index * 32 + offset}`),
                });
            });
            expect(input).toEqual(before);
        }
    });

    it.each(['layered', 'application'])('does not confuse endpoint tuples containing separators in %s', view => {
        const input: HubContext = { hubApi: 0, document: {
            nodes: ['a', 'b:c', 'a:b', 'c'].map(id => ({ 'unique-id': id, 'node-type': 'service' })),
            relationships: [connects('first', 'a', 'b:c'), connects('second', 'a:b', 'c')],
        } };
        const result = project(input, new URLSearchParams({ view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges.map(edge => edge.calm)).toEqual([['first'], ['second']]);
    });
});

interface ApprovedCase {
    given: { view: string; document: HubContext['document'] };
    expect: {
        edges: Array<{ type: string; source: string; target: string; relationship: string }>;
        visible?: string[];
        group?: { parent: string; child: string };
    };
}
const spec = JSON.parse(readFileSync(new URL('../../../layers.spec.json', import.meta.url), 'utf8')) as { cases: Record<string, ApprovedCase> };
describe('Approved Layers meaning examples', () => {
    it.each(Object.entries(spec.cases))('%s', (_name, example) => {
        const result = project({ hubApi: 0, document: example.given.document }, new URLSearchParams({ view: example.given.view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        const elements = [...result.graph.nodes, ...result.graph.groups];
        expect(new Set(elements.map(element => element.id)).size).toBe(elements.length);
        const identity = (id: string) => {
            const element = elements.find(element => element.id === id);
            expect(element?.calm).toHaveLength(1);
            return element!.calm[0];
        };
        const edges = result.graph.edges.map(edge => {
            expect(edge.calm).toHaveLength(1);
            expect(edge.tags).toHaveLength(1);
            return { type: edge.tags[0], source: identity(edge.source), target: identity(edge.target), relationship: edge.calm[0] };
        });
        expect(edges).toHaveLength(example.expect.edges.length);
        expect(edges).toEqual(expect.arrayContaining(example.expect.edges));
        for (const id of example.expect.visible ?? []) expect(result.graph.nodes.some(node => node.calm[0] === id)).toBe(true);
        if (example.expect.group) {
            const { parent, child } = example.expect.group;
            const group = result.graph.groups.find(group => group.calm[0] === parent)!;
            expect(group).toBeDefined();
            expect(result.graph.nodes.some(node => node.calm[0] === child && node.group === group.id)).toBe(true);
            expect(result.graph.edges.some(edge => edge.source === group.id)).toBe(true);
        }
    });
});
