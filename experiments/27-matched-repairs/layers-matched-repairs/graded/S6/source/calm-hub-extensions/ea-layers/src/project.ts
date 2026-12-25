import { checkSize, clip, ProviderError, type LensInput } from '../../provider.js';

type Layer = 'Business' | 'Application' | 'Technology';

interface CalmNode {
    'unique-id': string;
    'node-type': string;
    name?: string;
    description?: string;
}

interface CalmRelationship {
    'unique-id': string;
    description?: string;
    'relationship-type': {
        connects?: { source: { node: string }; destination: { node: string } };
        interacts?: { actor: string; nodes: string[] };
        'composed-of'?: { container: string; nodes: string[] };
        'deployed-in'?: { container: string; nodes: string[] };
    };
}

interface Edge {
    id: string;
    source: string;
    target: string;
    label?: string;
    tags: string[];
    calm: string[];
}

const TYPES: Record<string, { layer: Layer; element: string }> = {
    actor: { layer: 'Business', element: 'Business Actor' },
    ecosystem: { layer: 'Business', element: 'Grouping' },
    system: { layer: 'Application', element: 'Application Component' },
    service: { layer: 'Application', element: 'Application Component' },
    webclient: { layer: 'Application', element: 'Application Component' },
    'data-asset': { layer: 'Application', element: 'Data Object' },
    database: { layer: 'Technology', element: 'System Software' },
    ldap: { layer: 'Technology', element: 'Technology Service' },
    network: { layer: 'Technology', element: 'Communication Network' },
};
const UNKNOWN = { layer: 'Application' as Layer, element: 'Application Component' };
const LAYERS: Layer[] = ['Business', 'Application', 'Technology'];

const typeOf = (node: CalmNode) => TYPES[node['node-type']] ?? UNKNOWN;

// Cell and padding sizes of the fixed layered layout, in the pixels of the notation shapes.
const CELL = { width: 230, height: 140 };
const PADDING = { x: 30, y: 40 };
const PER_ROW = 5;
// The most CALM ids that the lens schema allows on one element.
const MAX_CALM_IDS = 32;

// One arrow for each pair of ends, direction and kind, so that arrows do not hide each other.
// The first edge gives the presentation. More ids than one arrow holds start another arrow.
function combine(edges: Edge[]) {
    const combined: Edge[] = [];
    const arrows = new Map<string, { last: Edge; seen: Set<string> }>();
    const push = (edge: Edge, calm: string[]) => {
        const added = { ...edge, id: `edge-${combined.length}`, calm };
        combined.push(added);
        return added;
    };
    for (const edge of edges) {
        const key = JSON.stringify([edge.source, edge.target, edge.tags]);
        const arrow = arrows.get(key);
        if (!arrow) {
            arrows.set(key, { last: push(edge, [...edge.calm]), seen: new Set(edge.calm) });
            continue;
        }
        for (const id of edge.calm) {
            if (arrow.seen.has(id)) continue;
            arrow.seen.add(id);
            if (arrow.last.calm.length === MAX_CALM_IDS) arrow.last = push(arrow.last, []);
            arrow.last.calm.push(id);
        }
    }
    return combined;
}

export function projectLens(input: LensInput, query: URLSearchParams) {
    const view = query.get('view') ?? 'layered';
    if (view !== 'layered' && view !== 'application') throw new ProviderError(400, 'Unknown view');

    const architecture = input.document as { nodes?: CalmNode[]; relationships?: CalmRelationship[] };
    const all = new Map((architecture.nodes ?? []).map((node) => [node['unique-id'], node]));
    const relationships = architecture.relationships ?? [];

    const parent = new Map<string, string>();
    const ancestorOrSelf = (id: string, of: string) => {
        for (let current: string | undefined = of; current; current = parent.get(current)) if (current === id) return true;
        return false;
    };
    for (const relationship of relationships) {
        const composed = relationship['relationship-type']['composed-of'];
        if (!composed || !all.has(composed.container)) continue;
        for (const child of composed.nodes) {
            if (all.has(child) && !parent.has(child) && !ancestorOrSelf(child, composed.container)) {
                parent.set(child, composed.container);
            }
        }
    }

    const shown = new Map(
        [...all].filter(([, node]) =>
            view === 'layered' || typeOf(node).layer === 'Application' || node['node-type'] === 'ecosystem')
    );
    // Application view: a node with shown parts is drawn as the group around them.
    const composite = new Set(view === 'application'
        ? [...shown.keys()].map((id) => parent.get(id)).filter((id): id is string => !!id && shown.has(id))
        : []);

    const edges: Edge[] = [];
    const add = (relationship: CalmRelationship, source: string, target: string, tag: string) => {
        if (!shown.has(source) || !shown.has(target) || source === target) return;
        edges.push({
            id: `edge-${edges.length}`,
            source,
            target,
            ...(relationship.description && { label: clip(relationship.description, 500) }),
            tags: [tag],
            calm: [relationship['unique-id']].filter((id) => id.length <= 256),
        });
    };
    // A database is infrastructure that serves its callers, so only a data asset is accessed.
    const isData = (id: string) => all.get(id)?.['node-type'] === 'data-asset';
    for (const relationship of relationships) {
        const type = relationship['relationship-type'];
        if (type.connects) {
            const source = type.connects.source.node;
            const target = type.connects.destination.node;
            // ArchiMate draws serving from the provider to the consumer, and access from the user to the data.
            if (isData(target)) add(relationship, source, target, 'Access');
            else if (isData(source)) add(relationship, target, source, 'Access');
            else add(relationship, target, source, 'Serving');
        }
        if (type.interacts) {
            for (const node of type.interacts.nodes) add(relationship, node, type.interacts.actor, 'Serving');
        }
        const composed = type['composed-of'];
        for (const child of composed?.nodes ?? []) {
            // A group already shows the composition.
            if (parent.get(child) === composed!.container && composite.has(composed!.container)) continue;
            add(relationship, composed!.container, child, 'Composition');
        }
        const deployed = type['deployed-in'];
        for (const child of deployed?.nodes ?? []) add(relationship, deployed!.container, child, 'Assignment');
    }

    const tagsOf = (node: CalmNode) => {
        const { layer, element } = typeOf(node);
        return [layer, element, ...(TYPES[node['node-type']] ? [] : ['Guessed'])];
    };
    const toNode = (node: CalmNode, group?: string, position?: { x: number; y: number }) => ({
        id: node['unique-id'],
        label: clip(node.name || node['unique-id'], 200),
        ...(node.description && { tooltip: clip(node.description, 500) }),
        tags: tagsOf(node),
        ...(group && { group }),
        calm: [node['unique-id']].filter((id) => id.length <= 256),
        ...(position && { position }),
    });

    const groups: Record<string, unknown>[] = [];
    let nodes: ReturnType<typeof toNode>[] = [];
    if (view === 'layered') {
        const layers = LAYERS.map((layer) => ({
            layer,
            members: [...shown.values()].filter((node) => typeOf(node).layer === layer),
        })).filter(({ members }) => members.length > 0);
        const columns = Math.min(PER_ROW, Math.max(1, ...layers.map(({ members }) => members.length)));
        const placed = new Map<string, number>();
        let top = 0;
        for (const { layer, members } of layers) {
            // Put each element near what it relates to in the layers above, to cross fewer lines.
            const weight = (node: CalmNode) => {
                const neighbours = edges.flatMap((edge) => {
                    const other = edge.source === node['unique-id'] ? edge.target
                        : edge.target === node['unique-id'] ? edge.source : undefined;
                    return other !== undefined && placed.has(other) ? [placed.get(other)!] : [];
                });
                return neighbours.length === 0 ? PER_ROW : neighbours.reduce((a, b) => a + b, 0) / neighbours.length;
            };
            const ordered = [...members].sort((a, b) => weight(a) - weight(b));
            const id = `__layer__${layer}`;
            groups.push({
                id,
                label: `${layer} layer`,
                tags: [`${layer} Layer`],
                position: { x: 0, y: top },
            });
            ordered.forEach((node, index) => {
                placed.set(node['unique-id'], index % PER_ROW);
                nodes.push(toNode(node, id, {
                    x: PADDING.x + (index % columns) * CELL.width,
                    y: PADDING.y + Math.floor(index / columns) * CELL.height,
                }));
            });
            top += PADDING.y + Math.ceil(members.length / columns) * CELL.height + 50;
        }
    } else {
        for (const id of composite) {
            const node = shown.get(id)!;
            const container = parent.get(id);
            groups.push({
                id,
                label: clip(node.name || id, 200),
                ...(container && composite.has(container) && { parent: container }),
                tags: [node['node-type'] === 'ecosystem' ? 'Grouping' : 'Application Component'],
                calm: [id].filter((c) => c.length <= 256),
            });
        }
        nodes = [...shown.values()]
            .filter((node) => !composite.has(node['unique-id']))
            .map((node) => {
                const container = parent.get(node['unique-id']);
                return toNode(node, container && composite.has(container) ? container : undefined);
            });
    }
    // Combined only now, so that the layout above still weighs every relationship.
    const arrows = combine(edges);
    checkSize({ nodes, edges: arrows, groups });

    return {
        hubApi: 0,
        kind: 'graph',
        title: view === 'layered' ? 'Layered view' : 'Application cooperation view',
        layout: view === 'layered'
            ? { algorithm: 'fixed' }
            : { algorithm: 'layered', direction: 'right', spacing: 70 },
        graph: { groups, nodes, edges: arrows },
        controls: [{
            type: 'segmented',
            param: 'view',
            label: 'View',
            value: view,
            items: [{ value: 'layered', label: 'Layered' }, { value: 'application', label: 'Application' }],
        }],
    };
}
