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
        expect(result.graph.nodes.find(node => node.id === 'db')?.tags).toEqual(['Technology', 'System Software']);
        expect(result.graph.edges).toEqual([
            { id: 'composition:0', source: 'system', target: 'api', tags: ['Composition'], label: '', calm: ['composition'] },
            { id: 'read:0', source: 'db', target: 'api', tags: ['Serving'], label: '', calm: ['read'] },
        ]);
    });
    it('shows application cooperation and groups composed parts', () => {
        const result = project(context, new URLSearchParams({ view: 'application' }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.nodes.map(node => node.id)).toEqual(['api']);
        expect(result.graph.groups).toEqual([{ id: 'component:system', label: 'System', tags: ['Application Component'], calm: ['system'] }]);
        expect(result.graph.nodes.find(node => node.id === 'api')?.group).toBe('component:system');
        expect(result.graph.edges).toEqual([]);
    });
    it('refuses an unsupported view', () => expect(() => project(context, new URLSearchParams({ view: 'unsafe' }))).toThrow());
});

type Example = {
    given: { view: string; document: HubContext['document'] };
    expect: {
        edges: Array<{ type: string; source: string; target: string; relationship: string }>;
        visible?: string[];
        group?: { parent: string; child: string };
    };
};
const examples = JSON.parse(readFileSync(new URL('../../../layers.spec.json', import.meta.url), 'utf8')).cases as Record<string, Example>;

describe('Layers meaning contract', () => {
    it.each(Object.entries(examples))('preserves the approved %s meaning and identities', (_, example) => {
        const result = project({ hubApi: 0, document: example.given.document }, new URLSearchParams({ view: example.given.view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        const { graph } = result;
        const elements = [...graph.nodes, ...graph.groups];
        const identities = new Map(elements.map(element => [element.id, element.calm]));
        expect(identities.size).toBe(elements.length);
        const actual = graph.edges.map(edge => {
            expect(identities.get(edge.source)).toHaveLength(1);
            expect(identities.get(edge.target)).toHaveLength(1);
            expect(edge.calm).toHaveLength(1);
            expect(edge.tags).toHaveLength(1);
            return { type: edge.tags[0], source: identities.get(edge.source)![0], target: identities.get(edge.target)![0], relationship: edge.calm[0] };
        });
        expect(actual).toHaveLength(example.expect.edges.length);
        expect(actual).toEqual(expect.arrayContaining(example.expect.edges));
        for (const id of example.expect.visible ?? []) expect(graph.nodes.some(node => node.calm[0] === id)).toBe(true);
        if (example.expect.group) {
            const { parent, child } = example.expect.group;
            const group = graph.groups.find(group => group.calm[0] === parent)!;
            expect(group).toBeDefined();
            expect(graph.nodes.find(node => node.calm[0] === child)?.group).toBe(group.id);
            expect(graph.edges.some(edge => edge.source === group.id)).toBe(true);
            expect(graph.nodes.some(node => node.calm[0] === parent)).toBe(false);
        }
    });
});

describe('Layers mapping regressions', () => {
    it('retains nested groups and outside connections at either end without duplicate containers', () => {
        const document: HubContext['document'] = { nodes: ['outer', 'inner', 'part', 'peer', 'asset'].map(id => ({
            'unique-id': id, 'node-type': id === 'asset' ? 'data-asset' : 'service', name: 'Same label',
        })), relationships: [
            { 'unique-id': 'outer-parts', 'relationship-type': { 'composed-of': { container: 'outer', nodes: ['inner'] } } },
            { 'unique-id': 'inner-parts', 'relationship-type': { 'composed-of': { container: 'inner', nodes: ['part'] } } },
            { 'unique-id': 'more-parts', 'relationship-type': { 'composed-of': { container: 'outer', nodes: ['peer'] } } },
            { 'unique-id': 'call', 'relationship-type': { connects: { source: { node: 'inner' }, destination: { node: 'outer' } } } },
            { 'unique-id': 'access', 'relationship-type': { connects: { source: { node: 'asset' }, destination: { node: 'outer' } } } },
        ] };
        const before = structuredClone(document);
        const result = project({ hubApi: 0, document }, new URLSearchParams({ view: 'application' }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.groups).toHaveLength(2);
        expect(result.graph.groups.find(group => group.calm[0] === 'inner')?.parent).toBe('component:outer');
        expect(result.graph.nodes.map(node => node.id)).toEqual(['part', 'peer', 'asset']);
        expect(result.graph.nodes.find(node => node.id === 'part')?.group).toBe('component:inner');
        expect(result.graph.edges).toEqual([
            { id: 'call:0', source: 'component:outer', target: 'component:inner', tags: ['Serving'], label: '', calm: ['call'] },
            { id: 'access:0', source: 'component:outer', target: 'asset', tags: ['Access'], label: '', calm: ['access'] },
        ]);
        expect(result.graph.nodes.find(node => node.id === 'asset')?.tags).toEqual(['Application', 'Data Object']);
        expect(document).toEqual(before);
    });

    it.each(['layered', 'application'])('avoids drawing ID collisions in %s view', view => {
        const document: HubContext['document'] = { nodes: ['system', 'child', 'component:system', 'layer:Application'].map(id => ({
            'unique-id': id, 'node-type': 'service',
        })), relationships: [
            { 'unique-id': 'parts', 'relationship-type': { 'composed-of': { container: 'system', nodes: ['child'] } } },
        ] };
        const result = project({ hubApi: 0, document }, new URLSearchParams({ view }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        const elements = [...result.graph.nodes, ...result.graph.groups];
        expect(new Set(elements.map(element => element.id)).size).toBe(elements.length);
        expect(elements.filter(element => element.calm.length === 1).map(element => element.calm[0]).sort()).toEqual(document.nodes!.map(node => node['unique-id']).sort());
        for (const node of result.graph.nodes) if (node.group) expect(result.graph.groups.some(group => group.id === node.group)).toBe(true);
    });

    it.each(['layered', 'application'])('omits dangling endpoints and tolerates an empty document in %s view', view => {
        const query = new URLSearchParams({ view });
        const empty = project({ hubApi: 0, document: {} }, query);
        expect(validate(empty), JSON.stringify(validate.errors)).toBe(true);
        expect(empty.graph.nodes).toEqual([]);
        expect(empty.graph.edges).toEqual([]);
        const result = project({ hubApi: 0, document: { nodes: context.document.nodes, relationships: [
            { 'unique-id': 'missing-call', 'relationship-type': { connects: { source: { node: 'api' }, destination: { node: 'missing' } } } },
            { 'unique-id': 'missing-container', 'relationship-type': { 'composed-of': { container: 'missing', nodes: ['api'] } } },
            { 'unique-id': 'missing-child', 'relationship-type': { 'composed-of': { container: 'system', nodes: ['missing'] } } },
        ] } }, query);
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.edges).toEqual([]);
        expect(result.graph.groups.filter(group => group.calm.length)).toEqual([]);
    });
});
