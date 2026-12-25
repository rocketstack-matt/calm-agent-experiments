// Single-document projection. No knowledge of intents, files, timelines or check IDs.
import assert from 'node:assert/strict';

export function project(model) {
  const items = new Map(), edges = new Map(), flows = new Map(), ids = new Set();
  function reserve(id) {
    assert(typeof id === 'string' && id && !ids.has(id), `Missing or duplicate ID: ${id}`);
    ids.add(id);
  }
  for (const kind of ['node','relationship','flow']) {
    model[kind+'s'].forEach((value,i) => {
      const id = value['unique-id'];
      reserve(id);
      for (const face of value.interfaces ?? []) reserve(face['unique-id']);
      items.set(id,{id,kind,value,pointer:`#/${kind}s/${i}`});
    });
  }
  function node(id) {
    assert(items.get(id)?.kind === 'node', `Unknown node: ${id}`);
    return items.get(id).value;
  }
  function endpoint(end) {
    const owner = node(end.node);
    const interfaces = (end.interfaces ?? []).map(id => {
      const face = owner.interfaces?.find(f => f['unique-id'] === id);
      assert(face, `Interface ${id} does not belong to ${end.node}`);
      return face;
    });
    return {node:end.node,interfaces};
  }
  for (const rel of model.relationships) {
    const id = rel['unique-id'], type = rel['relationship-type'];
    assert(Object.keys(type).length === 1, `Ambiguous relationship ${id}`);
    if (type.connects) {
      edges.set(id,{source:endpoint(type.connects.source),destination:endpoint(type.connects.destination)});
    } else {
      const group = type['composed-of'];
      assert(group, `Unsupported relationship ${id}`);
      [group.container,...group.nodes].forEach(node);
      edges.set(id,{group});
    }
  }
  for (const flow of model.flows) {
    const steps = flow.transitions.toSorted((a,b) => a['sequence-number'] - b['sequence-number']);
    flows.set(flow['unique-id'],steps.map((step,i) => {
      const id = step['relationship-unique-id'], link = edges.get(id);
      assert(link?.source, `Unknown flow connection: ${id}`);
      assert(step['sequence-number'] === i+1, `Invalid sequence in ${flow['unique-id']}`);
      const direction = step.direction ?? 'source-to-destination';
      assert(['source-to-destination','destination-to-source'].includes(direction), `Invalid direction: ${id}`);
      const reverse = direction === 'destination-to-source';
      return {id,reverse,from:reverse ? link.destination : link.source,to:reverse ? link.source : link.destination,description:step.description};
    }));
  }
  function view(seeds,{neighbors=true}={}) {
    const selected = new Set(seeds);
    for (const id of seeds) {
      assert(items.has(id), `Unknown element: ${id}`);
      for (const step of flows.get(id) ?? []) selected.add(step.id);
      if (neighbors && items.get(id).kind === 'node') {
        for (const [edge,link] of edges) {
          if (link.source?.node === id || link.destination?.node === id) selected.add(edge);
        }
      }
    }
    for (const id of [...selected]) {
      const link = edges.get(id);
      if (link?.source) { selected.add(link.source.node); selected.add(link.destination.node); }
      if (link?.group) selected.add(link.group.container);
    }
    const affectedFlows = [...flows].filter(([,steps]) => steps.some(s => selected.has(s.id))).map(([id]) => id);
    const containers = [...edges].filter(([,edge]) => edge.group?.nodes.some(id => selected.has(id)))
      .map(([id,{group}]) => ({id,container:group.container,members:group.nodes.filter(x => selected.has(x))}));
    for (const group of containers) { selected.add(group.id); selected.add(group.container); }
    const controls = [];
    for (const id of selected) {
      for (const [name,control] of Object.entries(items.get(id).value.controls ?? {})) {
        assert(control.requirements?.length, `Missing requirements: ${id}/${name}`);
        for (const req of control.requirements) {
          assert(req.config?.['control-id'] === name && req.config.description && req['requirement-url'], `Unresolved control: ${id}/${name}`);
          controls.push({owner:id,name,requirement:req});
        }
      }
    }
    return {ids:[...selected],connections:Object.fromEntries([...edges].filter(([k,v]) => selected.has(k) && v.source)),
      flows:Object.fromEntries([...flows].filter(([k]) => selected.has(k))),affectedFlows,containers,controls};
  }
  return {items,view};
}
