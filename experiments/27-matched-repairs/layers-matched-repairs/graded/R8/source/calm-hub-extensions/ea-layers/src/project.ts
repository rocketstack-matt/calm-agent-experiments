import type { HubContext } from '../../common/server.js';

export function project(context: HubContext, query: URLSearchParams) {
    const view = query.get('view') ?? 'layered';
    if (!['layered', 'application'].includes(view)) throw new Error('Invalid Layers view');
    const layer = (type: string) => ['actor', 'person', 'business-actor'].includes(type) ? 'Business'
        : ['database', 'network', 'network-switch', 'host', 'server', 'webclient', 'system-software'].includes(type) ? 'Technology' : 'Application';
    const all = context.document.nodes ?? [];
    const nodeTypes = new Map(all.map(node => [node['unique-id'], node['node-type']]));
    const selected = all.filter(node => view === 'layered' || layer(node['node-type']) === 'Application');
    const ids = new Set(selected.map(node => node['unique-id']));
    const composed = (context.document.relationships ?? []).flatMap(r => r['relationship-type']['composed-of'] ? [r['relationship-type']['composed-of']] : []);
    const parents = new Map<string, string>();
    const drawingIds = new Set(ids);
    const groupId = (base: string) => {
        let id = base;
        for (let suffix = 1; drawingIds.has(id); suffix++) id = `${base}:${suffix}`;
        drawingIds.add(id);
        return id;
    };
    const components = new Map<string, string>();
    const groups = view === 'layered' ? ['Business', 'Application', 'Technology'].map(name => ({ id: groupId(`layer:${name}`), label: `${name} layer`, tags: [`${name} Layer`], calm: [] as string[] })) : [];
    if (view === 'application') for (const composition of composed) {
        if (!ids.has(composition!.container) || !composition!.nodes.some(id => ids.has(id) && id !== composition!.container)) continue;
        const parent = composition!.container;
        if (!components.has(parent)) {
            const id = groupId(`component:${parent}`);
            components.set(parent, id);
            groups.push({ id, label: (all.find(n => n['unique-id'] === parent)?.name ?? parent).slice(0, 200), tags: ['Application Component'], calm: [parent] });
        }
        for (const child of composition!.nodes) if (ids.has(child) && child !== parent) parents.set(child, components.get(parent)!);
    }
    const nodes = selected.filter(node => !components.has(node['unique-id'])).map(node => {
        const type = node['node-type'], name = layer(type);
        const shape = type === 'data-asset' ? 'Data Object' : name === 'Business' ? 'Business Actor' : name === 'Application' ? 'Application Component'
            : type.includes('network') ? 'Communication Network' : 'System Software';
        return { id: node['unique-id'], label: (node.name ?? node['unique-id']).slice(0, 200), description: (node.description ?? '').slice(0, 500),
            metadata: type, tags: [name, shape], calm: [node['unique-id']],
            ...(view === 'layered' ? { group: groups.find(group => group.tags.includes(`${name} Layer`))!.id } : parents.has(node['unique-id']) ? { group: parents.get(node['unique-id']) } : {}) };
    });
    const edges = (context.document.relationships ?? []).flatMap(relationship => {
        const type = relationship['relationship-type'];
        const structure = type['composed-of'] ?? type['deployed-in'];
        const ends = type.connects ? [[type.connects.source.node, type.connects.destination.node]] : type.interacts ? type.interacts.nodes.map(id => [type.interacts!.actor, id])
            : view === 'layered' && structure ? structure.nodes.map(id => [structure.container, id]) : [];
        const tag = type['composed-of'] ? 'Composition' : type['deployed-in'] ? 'Assignment' : 'Serving';
        return ends.filter(([source, target]) => ids.has(source) && ids.has(target)).map(([source, target], index) => {
            const access = !!type.connects && (nodeTypes.get(source) === 'data-asset' || nodeTypes.get(target) === 'data-asset');
            if ((!structure && !access) || (access && nodeTypes.get(source) === 'data-asset')) [source, target] = [target, source];
            return { id: `${relationship['unique-id']}:${index}`,
                source: components.get(source) ?? source, target: components.get(target) ?? target,
                tags: [access ? 'Access' : tag], label: (relationship.description ?? '').slice(0, 500), calm: [relationship['unique-id']] };
        });
    });
    return { hubApi: 0, kind: 'graph', title: view === 'layered' ? 'Architecture layers' : 'Application cooperation', layout: { algorithm: 'layered', direction: 'down' },
        graph: { groups: groups.map(group => ({ ...group, ...(parents.has(group.calm[0]) ? { parent: parents.get(group.calm[0]) } : {}) })), nodes, edges }, controls: [{ type: 'segmented', param: 'view', label: 'View', value: view,
            items: [{ value: 'layered', label: 'Layered' }, { value: 'application', label: 'Application' }] }] };
}
