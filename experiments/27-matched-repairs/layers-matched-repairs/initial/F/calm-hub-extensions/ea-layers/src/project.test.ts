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
        expect(result.graph.edges[0].tags).toEqual(['Access']);
    });
    it('shows application cooperation and groups composed parts', () => {
        const result = project(context, new URLSearchParams({ view: 'application' }));
        expect(validate(result), JSON.stringify(validate.errors)).toBe(true);
        expect(result.graph.nodes.map(node => node.id)).toEqual(['system', 'api']);
        expect(result.graph.nodes.find(node => node.id === 'api')?.group).toBe('component:system');
        expect(result.graph.edges).toEqual([]);
    });
    it('refuses an unsupported view', () => expect(() => project(context, new URLSearchParams({ view: 'unsafe' }))).toThrow());
});
