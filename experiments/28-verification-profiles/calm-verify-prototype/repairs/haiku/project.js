const technology = new Set(['database', 'network', 'host', 'machine', 'storage', 'webclient']);
const layer = node => node['node-type'] === 'actor' ? 'business' : technology.has(node['node-type']) ? 'technology' : 'application';
const tag = node => node['node-type'] === 'actor' ? 'Business Actor' : node['node-type'] === 'data-asset' ? 'Data Object' : node['node-type'] === 'network' ? 'Communication Network' : layer(node) === 'technology' ? 'System Software' : 'Application Component';
export function project(input, params) {
    const view = params.get('view') ?? 'layered';
    if (!['layered', 'application'].includes(view)) throw new Error('Invalid view');
    const source = input.document.nodes ?? [], relationships = input.document.relationships ?? [];
    const shown = source.filter(n => view !== 'application' || layer(n) === 'application');
    const ids = new Set(shown.map(n => n['unique-id']));
    const kind = id => shown.find(n => n['unique-id'] === id)?.['node-type'];
    const composed = relationships.map(r => r['relationship-type']?.['composed-of']).filter(r => r && ids.has(r.container));
    const containers = new Set(view === 'application' ? composed.map(r => r.container) : []);
    const parent = new Map();
    for (const r of composed) for (const child of r.nodes) {
        if (!ids.has(child) || child === r.container || parent.has(child)) continue;
        let ancestor = r.container, cyclic = false;
        for (let i = 0; ancestor && i <= shown.length; i++, ancestor = parent.get(ancestor)) if (ancestor === child) { cyclic = true; break; }
        if (!cyclic) parent.set(child, r.container);
    }
    const groups = view === 'layered' ? ['business', 'application', 'technology'].map(id => ({ id: `layer:${id}`, label: `${id[0].toUpperCase()}${id.slice(1)}`, tags: [`${id[0].toUpperCase()}${id.slice(1)} Layer`] })) : shown.filter(n => containers.has(n['unique-id'])).map(n => ({ id: n['unique-id'], label: n.name ?? n['unique-id'], tags: ['Application Component'], calm: [n['unique-id']], ...(parent.has(n['unique-id']) ? { parent: parent.get(n['unique-id']) } : {}) }));
    const nodes = shown.filter(n => !containers.has(n['unique-id'])).map(n => ({ id: n['unique-id'], label: (n.name ?? n['unique-id']).slice(0, 200), description: (n.description ?? '').slice(0, 500), metadata: n['node-type'], tags: [layer(n)[0].toUpperCase() + layer(n).slice(1), tag(n)], calm: [n['unique-id']], ...(view === 'layered' ? { group: `layer:${layer(n)}` } : parent.has(n['unique-id']) ? { group: parent.get(n['unique-id']) } : {}) }));
    const edges = [];
    const add = (from, to, r, type) => edges.push({ id: `${r['unique-id']}:${edges.length}`, source: from, target: to, label: (r.description ?? '').slice(0, 500), tags: [type], calm: [r['unique-id']] });
    const serve = (caller, provider, r) => kind(provider) === 'data-asset' ? add(caller, provider, r, 'Access') : kind(caller) === 'data-asset' ? add(provider, caller, r, 'Access') : add(provider, caller, r, 'Serving');
    for (const r of relationships) {
        const type = r['relationship-type'] ?? {};
        if (type.connects) {
            const caller = type.connects.source.node, provider = type.connects.destination.node;
            if (ids.has(caller) && ids.has(provider)) serve(caller, provider, r);
        } else if (type.interacts) {
            for (const id of type.interacts.nodes) if (ids.has(type.interacts.actor) && ids.has(id)) serve(type.interacts.actor, id, r);
        } else if (view === 'layered' && (type['composed-of'] || type['deployed-in'])) {
            const { container, nodes: children } = type['composed-of'] ?? type['deployed-in'];
            for (const id of children) if (ids.has(container) && ids.has(id)) add(container, id, r, type['composed-of'] ? 'Composition' : 'Assignment');
        }
    }
    return { hubApi: 0, kind: 'graph', title: view === 'application' ? 'Application cooperation' : 'Architecture layers', layout: { algorithm: 'layered', direction: 'down' }, graph: { groups, nodes, edges }, controls: [{ type: 'segmented', param: 'view', value: view, items: [{ value: 'layered', label: 'Layered' }, { value: 'application', label: 'Application' }] }] };
}
