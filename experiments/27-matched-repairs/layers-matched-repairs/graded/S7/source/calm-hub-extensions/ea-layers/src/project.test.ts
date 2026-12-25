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
    const connects = (id: string, source = 'a', target = 'b', description = id) => ({
        'unique-id': id, description,
        'relationship-type': { connects: { source: { node: source }, destination: { node: target } } },
    });
    const document = (relationships: NonNullable<HubContext['document']['relationships']>): HubContext['document'] => ({
        nodes: [
            { 'unique-id': 'a', 'node-type': 'service' },
            { 'unique-id': 'b', 'node-type': 'service' },
            { 'unique-id': 'asset', 'node-type': 'data-asset' },
        ],
        relationships,
    });

    it.each(['layered', 'application'])('combines directed peers with first presentation and distinct ordered IDs in %s', view => {
        const input = document([
            connects('first', 'a', 'b', 'First label'),
            connects('reverse', 'b', 'a'),
            connects('second'),
            connects('first', 'a', 'b', 'Duplicate label'),
            connects('third'),
        ]);
        const original = structuredClone(input);
        const result = project({ hubApi: 0, document: input }, new URLSearchParams({ view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges).toEqual([
            { id: 'first:0', source: 'b', target: 'a', label: 'First label', tags: ['Serving'], calm: ['first', 'second', 'third'] },
            { id: 'reverse:0', source: 'a', target: 'b', label: 'reverse', tags: ['Serving'], calm: ['reverse'] },
        ]);
        expect(input).toEqual(original);
    });

    it.each(['layered', 'application'])('combines after Access direction mapping without combining kinds in %s', view => {
        const result = project({ hubApi: 0, document: document([
            connects('read', 'a', 'asset'),
            connects('write', 'asset', 'a'),
            { 'unique-id': 'serve', 'relationship-type': { interacts: { actor: 'asset', nodes: ['a', 'a'] } } },
        ]) }, new URLSearchParams({ view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges).toEqual([
            { id: 'read:0', source: 'a', target: 'asset', label: 'read', tags: ['Access'], calm: ['read', 'write'] },
            { id: 'serve:0', source: 'a', target: 'asset', label: '', tags: ['Serving'], calm: ['serve'] },
        ]);
    });

    it('keeps Composition, Assignment and Serving separate on the same layered endpoints', () => {
        const result = project({ hubApi: 0, document: document([
            { 'unique-id': 'parts', 'relationship-type': { 'composed-of': { container: 'a', nodes: ['b', 'b'] } } },
            { 'unique-id': 'deploy', 'relationship-type': { 'deployed-in': { container: 'a', nodes: ['b'] } } },
            connects('call', 'b', 'a'),
            { 'unique-id': 'more-parts', 'relationship-type': { 'composed-of': { container: 'a', nodes: ['b'] } } },
        ]) }, new URLSearchParams());
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges.map(edge => ({ source: edge.source, target: edge.target, tags: edge.tags, calm: edge.calm }))).toEqual([
            { source: 'a', target: 'b', tags: ['Composition'], calm: ['parts', 'more-parts'] },
            { source: 'a', target: 'b', tags: ['Assignment'], calm: ['deploy'] },
            { source: 'a', target: 'b', tags: ['Serving'], calm: ['call'] },
        ]);
    });

    for (const view of ['layered', 'application']) {
        it.each([32, 33, 64, 65])(`batches selection IDs at the contract limit in ${view} (%i IDs)`, count => {
            const ids = Array.from({ length: count }, (_, index) => `r${index}`);
            const relationships = ids.flatMap(id => [connects(id), connects(id)]);
            relationships.push(connects('r0'), connects(`r${count - 1}`));
            const result = project({ hubApi: 0, document: document(relationships) }, new URLSearchParams({ view }));
            expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
            expect(result.graph.edges).toHaveLength(Math.ceil(count / 32));
            expect(result.graph.edges.flatMap(edge => edge.calm)).toEqual(ids);
            expect(new Set(result.graph.edges.map(edge => edge.id)).size).toBe(result.graph.edges.length);
            result.graph.edges.forEach((edge, index) => {
                expect(edge).toEqual({
                    id: `r${index * 32}:0`, source: 'b', target: 'a', label: `r${index * 32}`,
                    tags: ['Serving'], calm: ids.slice(index * 32, (index + 1) * 32),
                });
            });
        });
    }

    it('combines connections to application component groups', () => {
        const input = document([
            { 'unique-id': 'parts', 'relationship-type': { 'composed-of': { container: 'a', nodes: ['b'] } } },
            connects('first', 'a', 'asset'),
            connects('second', 'asset', 'a'),
        ]);
        const result = project({ hubApi: 0, document: input }, new URLSearchParams({ view: 'application' }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges).toEqual([
            { id: 'first:0', source: 'component:a', target: 'asset', label: 'first', tags: ['Access'], calm: ['first', 'second'] },
        ]);
    });

    it.each(['layered', 'application'])('does not confuse endpoint tuples containing delimiters in %s', view => {
        const input = document([connects('first', 'a|b', 'c'), connects('second', 'a', 'b|c')]);
        input.nodes = ['a|b', 'c', 'a', 'b|c'].map(id => ({ 'unique-id': id, 'node-type': 'service' }));
        const result = project({ hubApi: 0, document: input }, new URLSearchParams({ view }));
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
