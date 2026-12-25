import type { HubContext } from '../../common/server.js';

export function project(context: HubContext, query: URLSearchParams) {
    const view = query.get('view') ?? 'layered';
    if (!['layered', 'application'].includes(view)) throw new Error('Invalid Layers view');
    const layer = (type: string) => ['actor', 'person', 'business-actor'].includes(type) ? 'Business'
        : ['database', 'network', 'network-switch', 'host', 'server', 'webclient', 'system-software'].includes(type) ? 'Technology' : 'Application';
    const all = context.document.nodes ?? [];
    const selected = all.filter(node => view === 'layered' || layer(node['node-type']) === 'Application');
    const ids = new Set(selected.map(node => node['unique-id']));
    const byId = new Map(all.map(node => [node['unique-id'], node]));
    const drawingIds = new Set(ids);
    const groupId = (base: string) => {
        let id = base.slice(0, 120), suffix = 0;
        while (drawingIds.has(id)) id = `${base.slice(0, 120)}:${++suffix}`;
        drawingIds.add(id);
        return id;
    };
    const composed = (context.document.relationships ?? []).flatMap(r => r['relationship-type']['composed-of'] ? [r['relationship-type']['composed-of']] : []);
    const parents = new Map<string, string>();
    const components = new Map<string, string>();
    const groups: Array<{ id: string; label: string; tags: string[]; calm: string[]; parent?: string }> = view === 'layered'
        ? ['Business', 'Application', 'Technology'].map(name => ({ id: groupId(`layer:${name}`), label: `${name} layer`, tags: [`${name} Layer`], calm: [] })) : [];
    if (view === 'application') for (const composition of composed) {
        if (!ids.has(composition!.container) || !composition!.nodes.some(id => ids.has(id) && id !== composition!.container)) continue;
        const parent = composition!.container;
        if (!components.has(parent)) {
            const id = groupId(`component:${parent}`);
            components.set(parent, id);
            groups.push({ id, label: (byId.get(parent)?.name ?? parent).slice(0, 200), tags: ['Application Component'], calm: [parent] });
        }
        for (const child of composition!.nodes) if (ids.has(child) && child !== parent) parents.set(child, components.get(parent)!);
    }
    for (const group of groups) if (parents.has(group.calm[0])) group.parent = parents.get(group.calm[0]);
    const nodes = selected.filter(node => !components.has(node['unique-id'])).map(node => {
        const type = node['node-type'], name = layer(type);
        const shape = type === 'data-asset' ? 'Data Object' : name === 'Business' ? 'Business Actor' : name === 'Application' ? 'Application Component'
            : type === 'database' ? 'Technology Service' : type.includes('network') ? 'Communication Network' : 'System Software';
        return { id: node['unique-id'], label: (node.name ?? node['unique-id']).slice(0, 200), description: (node.description ?? '').slice(0, 500),
            metadata: type, tags: [name, shape], calm: [node['unique-id']],
            ...(view === 'layered' ? { group: groups.find(group => group.tags.includes(`${name} Layer`))!.id } : parents.has(node['unique-id']) ? { group: parents.get(node['unique-id']) } : {}) };
    });
    const projectedEdges = (context.document.relationships ?? []).flatMap(relationship => {
        const type = relationship['relationship-type'];
        const structure = type['composed-of'] ?? type['deployed-in'];
        const ends = type.connects ? [[type.connects.source.node, type.connects.destination.node]]
            : type.interacts ? type.interacts.nodes.map(id => [type.interacts!.actor, id])
            : view === 'layered' && structure ? structure.nodes.map(id => [structure.container, id]) : [];
        return ends.filter(([source, target]) => ids.has(source) && ids.has(target)).map(([from, to], index) => {
            let source = from, target = to;
            let tag = type['composed-of'] ? 'Composition' : type['deployed-in'] ? 'Assignment' : 'Serving';
            if (type.connects && ((byId.get(from)?.['node-type'] === 'service' && byId.get(to)?.['node-type'] === 'data-asset')
                || (byId.get(to)?.['node-type'] === 'service' && byId.get(from)?.['node-type'] === 'data-asset'))) {
                tag = 'Access';
                if (byId.get(from)?.['node-type'] === 'data-asset') [source, target] = [to, from];
            } else if (tag === 'Serving') [source, target] = [to, from];
            return {
                id: `${relationship['unique-id']}:${index}`, source: components.get(source) ?? source, target: components.get(target) ?? target, label: (relationship.description ?? '').slice(0, 500),
                tags: [tag], calm: [relationship['unique-id']],
            };
        });
    });
    const edges: typeof projectedEdges = [];
    const parallel = new Map<string, { edge: typeof projectedEdges[number]; seen: Set<string> }>();
    for (const edge of projectedEdges) {
        const key = JSON.stringify([edge.source, edge.target, edge.tags]);
        const group = parallel.get(key);
        const id = edge.calm[0];
        if (group?.seen.has(id)) continue;
        if (!group) {
            parallel.set(key, { edge, seen: new Set([id]) });
            edges.push(edge);
        } else {
            group.seen.add(id);
            if (group.edge.calm.length < 32) group.edge.calm.push(id);
            else {
                group.edge = edge;
                edges.push(edge);
            }
        }
    }
    return { hubApi: 0, kind: 'graph', title: view === 'layered' ? 'Architecture layers' : 'Application cooperation', layout: { algorithm: 'layered', direction: 'down' },
        graph: { groups, nodes, edges }, controls: [{ type: 'segmented', param: 'view', label: 'View', value: view,
            items: [{ value: 'layered', label: 'Layered' }, { value: 'application', label: 'Application' }] }] };
}
