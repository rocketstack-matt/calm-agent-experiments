import assert from 'node:assert/strict';
import {isDeepStrictEqual as same} from 'node:util';
import {basename,dirname,join} from 'node:path';
import {existsSync,lstatSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {project} from './graph.mjs';

const uid = 'unique-id';
const idOf = ref => ref.split(':')[2];
const text = s => typeof s === 'string' && s.trim().length > 0;
function exact(actual,expected,what) {
  assert(Array.isArray(actual) && same(actual.toSorted(),expected.toSorted()), `Inconsistent ${what}: expected ${expected.join(', ')}`);
}
function fields(a,b,path='') {
  if (same(a,b)) return [];
  if (![a,b].every(x => x && typeof x === 'object' && !Array.isArray(x))) return [path];
  return [...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(key =>
    fields(a[key],b[key],path+'/'+key.replaceAll('~','~0').replaceAll('/','~1')));
}

export function resolveIntent(file,{check,element}={}) {
  const folder = dirname(file), intent = basename(file), inputs = {};
  function read(name) {
    assert(typeof name === 'string' && /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.json$/.test(name), `Expected a sibling JSON file: ${name}`);
    const path = join(folder,name);
    assert(lstatSync(path).isFile(), `Not a regular packet file: ${name}`);
    const bytes = readFileSync(path);
    inputs[name] = {bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
    return JSON.parse(bytes);
  }
  const dec = read(intent), d = dec.data, route = d.route;
  assert(text(dec[uid]) && dec.type === 'change-intent' && same(dec['target-type'],['architecture']), 'Expected an architecture change-intent');
  assert(d.extent === 'complete' && route.mode === 'timeline' && d.environment === 'isolated-hub-replay','Only complete Hub replay timeline steps are supported');
  const timeline = read(route.timeline), moments = timeline.moments;
  const from = moments.at(-2), to = moments.at(-1), path = m => m.details['detailed-architecture'];
  assert(new Set(moments.map(m => m[uid])).size === moments.length && moments.every((m,i) => text(m[uid]) && m.predecessor === moments[i-1]?.[uid]),'Expected a linear timeline with unique moments and matching predecessors');
  assert(from && from[uid] === timeline['current-moment'] && from[uid] === route['from-moment'] && to[uid] === route['to-moment'] && !Object.hasOwn(to,'valid-from'),'Expected current source and one undated successor, without future moments');
  assert(d.base === path(from) && same(dec.target,[d.base]) && path(to) !== d.base,'Inconsistent target, base or destination');
  const spec = read(d.spec.uri);
  assert(text(spec.id) && spec.id === d.spec.id && text(spec.outcome) && text(spec.rollback),'Missing or mismatched specification');
  const clauses = Object.keys(spec.clauses);
  exact(d.spec.clauses,['#/outcome',...clauses.map(k => '#/clauses/'+k),'#/rollback'],'clause pointers');
  assert(clauses.every(k => /^[a-z0-9-]+$/.test(k) && text(spec.clauses[k])),'Invalid clause');
  exact(d.requires,['accepted-base'],'prerequisites');
  exact(d.verify,[...clauses,'regression','release'],'verification checks');
  exact(Object.keys(spec.checks),[...d.requires,...d.verify],'specification checks');
  const base = project(read(d.base)), next = project(read(path(to)));
  const graphs = {base,to:next};
  function lookup(ref) {
    const [side,kind,id] = ref.split(':');
    assert(/^(base|to):(node|relationship|flow):[a-z0-9-]+$/.test(ref) && graphs[side].items.get(id)?.kind === kind,`Unresolved reference: ${ref}`);
    return id;
  }
  for (const [key,c] of Object.entries(spec.checks)) {
    assert([c.expect,c.reviewer,c.evidence,...Object.values(c.cases ?? {})].every(text) && c.covers.length,`Incomplete check: ${key}`);
    c.covers.forEach(lookup);
    for (const [name,digest] of Object.entries(c.files ?? {})) {
      if (!Object.hasOwn(inputs,name)) read(name);
      assert(inputs[name].sha256 === digest,`Contract content changed: ${name}`);
    }
  }
  const scope = d['implementation-scope'];
  assert(new Set(scope).size === scope.length && d.preserve.length && new Set(d.preserve).size === d.preserve.length,'Missing protections or duplicate scope');
  const refs = [...scope,...d.preserve,...Object.values(spec.checks).flatMap(c => c.covers)];
  refs.forEach(lookup);
  exact(dec['applies-to'],[...new Set(refs.filter(r => r.startsWith('base:')).map(idOf))],'applies-to');
  const added = [], removed = [], modified = [];
  for (const [id,x] of next.items) {
    const old = base.items.get(id);
    if (!old) added.push(`to:${x.kind}:${id}`);
    else {
      assert(old.kind === x.kind,`Changed element kind: ${id}`);
      const delta = fields(old.value,x.value);
      if (!delta.length) continue;
      const ref = `base:${x.kind}:${id}`, change = d.modify.find(c => c.base === ref);
      assert(change?.to === `to:${x.kind}:${id}`,`Missing or mismatched modification: ${id}`);
      exact(change.fields,delta,`changed fields for ${id}`);
      modified.push(ref);
    }
  }
  for (const [id,x] of base.items) if (!next.items.has(id)) removed.push(`base:${x.kind}:${id}`);
  exact(d.add,added,'additions'); exact(d.remove,removed,'removals'); exact(d.modify.map(c => c.base),modified,'modifications');
  const changed = [...added,...removed,...modified];
  for (const ref of changed) assert(scope.includes(ref),`Outside implementation scope: ${ref}`);
  for (const ref of d.preserve) assert(ref.startsWith('base:') && !changed.includes(ref),`Cannot preserve ${ref}`);
  const source = existsSync(join(folder,'source-index.json')) ? read('source-index.json') : null;
  if (source) {
    assert(source.moment === from[uid] && /^[a-f0-9]{40}$/.test(source.commit),'Wrong source index for timeline');
    exact(Object.keys(source.sources),[...base.items.keys()],'baseline source map');
    for (const paths of [...Object.values(source.sources)]) {
      assert(Array.isArray(paths) && paths.length && paths.every(p => text(p) && !p.startsWith('/') && !p.split('/').includes('..')), 'Invalid baseline path');
    }
  }
  assert(!(check && element),'Choose either --check or --element');
  if (check) assert(Object.hasOwn(spec.checks,check),`Unknown check: ${check}`);
  const ids = check ? spec.checks[check].covers.map(idOf) : element ? [element] : [...scope,...d.preserve].map(idOf);
  if (element) assert(base.items.has(element) || next.items.has(element),`Unknown element: ${element}`);
  const views = {};
  for (const [side,g] of Object.entries(graphs)) {
    const seeds = [...new Set(ids.filter(id => g.items.has(id)))];
    const v = g.view(seeds,{neighbors:!check});
    const file = side === 'base' ? d.base : path(to);
    const pointers = Object.fromEntries(v.ids.map(id => [id,file+g.items.get(id).pointer]));
    views[side] = {file,seeds,...v,pointers,element:element ? g.items.get(element)?.value : undefined};
  }
  const visible = new Set([...views.base.ids,...views.to.ids]);
  const inView = r => !(check || element) || visible.has(idOf(r));
  // An enclosing subsystem's source map also names unrelated siblings.
  const entries = new Set(ids);
  for (const view of Object.values(views)) {
    for (const [edge,link] of Object.entries(view.connections)) {
      entries.add(edge).add(link.source.node).add(link.destination.node);
    }
  }
  const checks = {};
  for (const k of [...d.requires,...d.verify]) {
    const c = spec.checks[k];
    const related = element && c.covers.some(ref => idOf(ref) === element);
    const detail = check === k || related;
    checks[k] = {phase:d.requires.includes(k)?'before':'verify',clause:spec.clauses[k],expect:c.expect,
      evidence:c.evidence,reviewer:c.reviewer,covers:c.covers,cases:detail ? c.cases : undefined,
      caseNames:Object.keys(c.cases ?? {}),files:Object.keys(c.files ?? {}),related:!!related};
  }
  return {intent,id:dec[uid],route,environment:d.environment,spec:d.spec,outcome:spec.outcome,rollback:spec.rollback,
    status:'Documents resolved only. Baseline, implementation and acceptance unverified.',check,element,inputs,checks,
    changes:{add:added.filter(inView),remove:removed.filter(inView),modify:d.modify.filter(c => inView(c.base)),
      unchangedScope:scope.filter(r => !changed.includes(r) && inView(r)),preserve:d.preserve},views,
    source:source && {commit:source.commit,proposedADRs:source['proposed-adrs'],
      paths:Object.fromEntries([...entries].filter(id => base.items.has(id)).map(id => [id,source.sources[id]]))}};
}
