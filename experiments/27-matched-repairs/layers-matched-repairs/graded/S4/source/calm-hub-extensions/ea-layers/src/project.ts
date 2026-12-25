import { LensError, type LensRequest } from '../../service.js';

interface Node {
    'unique-id': string;
    'node-type': string;
    name?: string;
}

interface Relationship {
    'unique-id': string;
    'relationship-type': {
        connects?: { source: { node: string }; destination: { node: string } };
        interacts?: { actor: string; nodes: string[] };
        'composed-of'?: { container: string; nodes: string[] };
        'deployed-in'?: { container: string; nodes: string[] };
    };
}

type Layer = 'Business' | 'Application' | 'Technology';

const LAYERS: Layer[] = ['Business', 'Application', 'Technology'];
const TYPES: Record<string, [Layer, string]> = {
    actor: ['Business', 'Business Actor'],
    system: ['Application', 'Application Component'],
    service: ['Application', 'Application Component'],
    webclient: ['Application', 'Application Component'],
    'data-asset': ['Application', 'Data Object'],
    interface: ['Application', 'Application Interface'],
    ecosystem: ['Application', 'Grouping'],
    database: ['Technology', 'System Software'],
    ldap: ['Technology', 'Technology Service'],
    network: ['Technology', 'Communication Network'],
};
const COLUMNS = 5;
const CELL = { width: 230, height: 150 };
// Lowers every other column, so that a line between two elements of a row passes clear of the one between them
const STAGGER = 60;
// The limit of the reply format
const MAX_EDGE_IDS = 32;

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export function projectLayers({ query, body }: Pick<LensRequest, 'query' | 'body'>) {
    const view = query.get('view') ?? 'layered';
    if (view !== 'layered' && view !== 'application') throw new LensError(400, 'Unknown view');
    const document = body.document as { nodes?: Node[]; relationships?: Relationship[] };
    const all = (document.nodes ?? []).slice(0, 500);
    const typeOf = new Map(all.map((n) => [n['unique-id'], TYPES[n['node-type']]]));
    const layerOf = (id: string): Layer => typeOf.get(id)?.[0] ?? 'Application';
    const known = new Set(all.map((n) => n['unique-id']));
    const relationships = document.relationships ?? [];

    const node = (n: Node) => {
        const [layer, element] = typeOf.get(n['unique-id']) ?? ['Application', 'Application Component'];
        return {
            id: n['unique-id'],
            label: cut(n.name || n['unique-id'], 200),
            tooltip: cut(`${element} (CALM ${n['node-type']})`, 500),
            tags: [layer, element, ...(typeOf.get(n['unique-id']) ? [] : ['Guessed'])],
            calm: [n['unique-id']],
        };
    };

    type Edge = { id: string; source: string; target: string; tags: string[]; calm: string[] };
    const edges: Edge[] = [];
    // Parallel relationships draw as one line. Each entry holds the edge that still takes IDs, and all IDs of the line.
    const lines = new Map<string, { edge: Edge; seen: Set<string> }>();
    const add = (relationship: Relationship, source: string, target: string, tag: string) => {
        if (!known.has(source) || !known.has(target) || source === target) return;
        const id = relationship['unique-id'];
        const key = JSON.stringify([source, target, tag]);
        const line = lines.get(key);
        if (line?.seen.has(id)) return;
        if (line && line.edge.calm.length < MAX_EDGE_IDS) {
            line.edge.calm.push(id);
            line.seen.add(id);
        } else if (edges.length < 2000) {
            const edge = { id: `e${edges.length}`, source, target, tags: [tag], calm: [id] };
            edges.push(edge);
            lines.set(key, { edge, seen: (line?.seen ?? new Set<string>()).add(id) });
        }
    };
    const isData = (id: string) => typeOf.get(id)?.[1] === 'Data Object';
    for (const relationship of relationships) {
        const type = relationship['relationship-type'];
        // ArchiMate serving points from the provider to its user, the reverse of a CALM call.
        // Access points to the data object, whichever end of the CALM relationship it is.
        if (type.connects) {
            const source = type.connects.source.node;
            const target = type.connects.destination.node;
            if (isData(target)) add(relationship, source, target, 'Access');
            else add(relationship, target, source, isData(source) ? 'Access' : 'Serving');
        }
        for (const target of type.interacts?.nodes ?? []) add(relationship, target, type.interacts!.actor, 'Serving');
        for (const child of type['deployed-in']?.nodes ?? []) add(relationship, type['deployed-in']!.container, child, 'Assignment');
    }

    const controls = [
        {
            type: 'segmented',
            param: 'view',
            label: 'View',
            value: view,
            items: [
                { value: 'layered', label: 'Layered' },
                { value: 'application', label: 'Application' },
            ],
        },
    ];
    const reply = (title: string, layout: object, groups: object[], nodes: object[], drawnEdges: Edge[]) => ({
        hubApi: 0,
        kind: 'graph',
        title,
        layout,
        graph: { groups, nodes, edges: drawnEdges },
        controls,
        panels: nodes.length
            ? []
            : [{ title: 'Notes', blocks: [{ type: 'alert', tone: 'info', text: 'This architecture has nothing to show in this view.' }] }],
    });

    if (view === 'layered') {
        for (const relationship of relationships) {
            const composed = relationship['relationship-type']['composed-of'];
            for (const child of composed?.nodes ?? []) add(relationship, composed!.container, child, 'Composition');
        }
        const groups: object[] = [];
        const nodes: object[] = [];
        let y = 0;
        for (const layer of LAYERS) {
            const members = all.filter((n) => layerOf(n['unique-id']) === layer);
            if (!members.length) continue;
            const id = `layer:${layer}`;
            groups.push({ id, label: `${layer} layer`, tags: [`${layer} Layer`], position: { x: 0, y } });
            members.forEach((member, i) => {
                nodes.push({
                    ...node(member),
                    group: id,
                    position: {
                        x: (i % COLUMNS) * CELL.width,
                        y: Math.floor(i / COLUMNS) * CELL.height + (i % COLUMNS % 2) * STAGGER,
                    },
                });
            });
            y += Math.ceil(members.length / COLUMNS) * CELL.height + STAGGER + 60;
        }
        return reply('Layered view', { algorithm: 'fixed' }, groups, nodes, edges);
    }

    const members = all.filter((n) => layerOf(n['unique-id']) === 'Application');
    const application = new Set(members.map((n) => n['unique-id']));
    // The first composer of a part holds it. A composition that would close a cycle is left out.
    const parent = new Map<string, string>();
    for (const relationship of relationships) {
        const composed = relationship['relationship-type']['composed-of'];
        if (!composed || !application.has(composed.container)) continue;
        for (const child of composed.nodes) {
            if (!application.has(child) || parent.has(child)) continue;
            let ancestor: string | undefined = composed.container;
            while (ancestor && ancestor !== child) ancestor = parent.get(ancestor);
            if (!ancestor) parent.set(child, composed.container);
        }
    }
    const holders = new Set(parent.values());
    const groups = members
        .filter((n) => holders.has(n['unique-id']))
        .slice(0, 200)
        .map((n) => {
            const { id, label, calm, tags } = node(n);
            const within = parent.get(id);
            return { id, label, calm, tags: [tags[1]], ...(within && { parent: within }) };
        });
    const nodes = members
        .filter((n) => !holders.has(n['unique-id']))
        .map((n) => {
            const within = parent.get(n['unique-id']);
            return { ...node(n), ...(within && { group: within }) };
        });
    const drawn = edges.filter((e) => application.has(e.source) && application.has(e.target));
    return reply('Application cooperation', { algorithm: 'layered', direction: 'right', spacing: 60 }, groups, nodes, drawn);
}
