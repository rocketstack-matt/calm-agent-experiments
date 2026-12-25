const technology = new Set(['database', 'network', 'host', 'machine', 'storage', 'webclient']);
const layer = node => node['node-type'] === 'actor' ? 'business' : technology.has(node['node-type']) ? 'technology' : 'application';
const tag = node => node['node-type'] === 'actor' ? 'Business Actor' : node['node-type'] === 'data-asset' ? 'Data Object' : node['node-type'] === 'network' ? 'Communication Network' : layer(node) === 'technology' ? 'System Software' : 'Application Component';
export function project(input, params) {
    const view = params.get('view') ?? 'layered';
    if (!['layered', 'application'].includes(view)) throw new Error('Invalid view');
    const source = input.document.nodes ?? [], relationships = input.document.relationships ?? [];
    const shown = source.filter(n => view !== 'application' || layer(n) === 'application');
    const byId = new Map(shown.map(n => [n['unique-id'], n]));
    const ids = new Set(shown.map(n => n['unique-id']));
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
    for (const r of relationships) {
        const type = r['relationship-type'] ?? {};
        let pairs = [];
        if (type.connects) {
            const caller = type.connects.source.node, provider = type.connects.destination.node;
            if (byId.get(provider)?.['node-type'] === 'data-asset') pairs = [[caller, provider, 'Access']];
            else if (byId.get(caller)?.['node-type'] === 'data-asset') pairs = [[provider, caller, 'Access']];
            else pairs = [[provider, caller, 'Serving']];
        } else if (type.interacts) {
            pairs = type.interacts.nodes.map(id => [id, type.interacts.actor, 'Serving']);
        } else if (view === 'layered') {
            const structure = type['composed-of'] ?? type['deployed-in'];
            if (structure) pairs = structure.nodes.map(id => [structure.container, id, type['composed-of'] ? 'Composition' : 'Assignment']);
        }
        for (const [source, target, relationshipTag] of pairs) if (ids.has(source) && ids.has(target)) edges.push({ id: `${r['unique-id']}:${edges.length}`, source, target, label: (r.description ?? '').slice(0, 500), tags: [relationshipTag], calm: [r['unique-id']] });
    }
    return { hubApi: 0, kind: 'graph', title: view === 'application' ? 'Application cooperation' : 'Architecture layers', layout: { algorithm: 'layered', direction: 'down' }, graph: { groups, nodes, edges }, controls: [{ type: 'segmented', param: 'view', value: view, items: [{ value: 'layered', label: 'Layered' }, { value: 'application', label: 'Application' }] }] };
}
