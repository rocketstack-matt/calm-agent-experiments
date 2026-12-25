import type { HubContext } from '../../common/server.js';

export function project(context: HubContext, query: URLSearchParams) {
    const view = query.get('view') ?? 'layered';
    if (!['layered', 'application'].includes(view)) throw new Error('Invalid Layers view');
    const layer = (type: string) => ['actor', 'person', 'business-actor'].includes(type) ? 'Business'
        : ['database', 'network', 'network-switch', 'host', 'server', 'webclient', 'system-software'].includes(type) ? 'Technology' : 'Application';
    const all = context.document.nodes ?? [];
    const selected = all.filter(node => view === 'layered' || layer(node['node-type']) === 'Application');
    const ids = new Set(selected.map(node => node['unique-id']));
    const composed = (context.document.relationships ?? []).flatMap(r => r['relationship-type']['composed-of'] ? [r['relationship-type']['composed-of']] : []);
    const parents = new Map<string, string>();
    const groups = view === 'layered' ? ['Business', 'Application', 'Technology'].map(name => ({ id: `layer:${name}`, label: `${name} layer`, tags: [`${name} Layer`], calm: [] as string[] })) : [];
    if (view === 'application') for (const composition of composed) {
        if (!ids.has(composition!.container) || !composition!.nodes.some(id => ids.has(id))) continue;
        const parent = composition!.container;
        groups.push({ id: `component:${parent}`, label: all.find(n => n['unique-id'] === parent)?.name ?? parent, tags: ['Application Component'], calm: [parent] });
        for (const child of composition!.nodes) if (ids.has(child) && child !== parent) parents.set(child, `component:${parent}`);
    }
    const nodes = selected.map(node => {
        const type = node['node-type'], name = layer(type);
        const shape = name === 'Business' ? 'Business Actor' : name === 'Application' ? 'Application Component'
            : type === 'database' ? 'Data Object' : type.includes('network') ? 'Communication Network' : 'System Software';
        return { id: node['unique-id'], label: (node.name ?? node['unique-id']).slice(0, 200), description: (node.description ?? '').slice(0, 500),
            metadata: type, tags: [name, shape], calm: [node['unique-id']],
            ...(view === 'layered' ? { group: `layer:${name}` } : parents.has(node['unique-id']) ? { group: parents.get(node['unique-id']) } : {}) };
    });
    const edges = (context.document.relationships ?? []).flatMap(relationship => {
        const type = relationship['relationship-type'];
        const ends = type.connects ? [[type.connects.source.node, type.connects.destination.node]] : type.interacts ? type.interacts.nodes.map(id => [type.interacts!.actor, id]) : [];
        return ends.filter(([source, target]) => ids.has(source) && ids.has(target)).map(([source, target], index) => ({
            id: `${relationship['unique-id']}:${index}`, source, target, label: (relationship.description ?? '').slice(0, 500),
            tags: [all.find(n => n['unique-id'] === target)?.['node-type'] === 'database' ? 'Access' : 'Serving'], calm: [relationship['unique-id']],
        }));
    });
    return { hubApi: 0, kind: 'graph', title: view === 'layered' ? 'Architecture layers' : 'Application cooperation', layout: { algorithm: 'layered', direction: 'down' },
        graph: { groups, nodes, edges }, controls: [{ type: 'segmented', param: 'view', label: 'View', value: view,
            items: [{ value: 'layered', label: 'Layered' }, { value: 'application', label: 'Application' }] }] };
}
