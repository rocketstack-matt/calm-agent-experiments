import {parseArgs} from 'node:util';
import {resolveIntent} from './intent.mjs';

const usage = 'calm context --intent FILE [--element ID | --check NAME] [--json]';
const id = ref => ref.split(':').at(-1);
const list = refs => refs.map(id).join(', ') || 'none';
const end = e => e.node + e.interfaces.map(i => ` (${i['unique-id']}: ${i.url})`).join('');
const path = steps => steps.map(s => (s.reverse ? 'reverse ' : '') + s.id).join(' → ');
const bullet = s => '- '+s;
function markdown(ctx) {
  const {intent,route,spec,source,checks,check,element,changes:c,views:{base,to}} = ctx;
  const focus = check || element;
  const out = [`# ${ctx.id} · ${route['from-moment']} → ${route['to-moment']}`, '',ctx.outcome,'',
    ctx.status, '',`**Before editing · accepted-base:** ${checks['accepted-base'].expect}`,
    source ? `Expected checkout: \`${source.commit}\`.` : 'No source index. Obtain the inherited revision and entry points from the runner.',
    '',`Sources: ${intent} → ${route.timeline} → ${base.file} and ${to.file}. Behaviour: ${spec.uri}.`, ''];
  if (focus) out.push(`**Focus: ${focus}.** This view does not narrow the assignment.`, '');
  if (check) {
    const x = checks[check];
    out.push(`## ${x.clause ?? check}`, '',x.expect, '',`Evidence for ${x.reviewer}: ${x.evidence}.`, '');
    if (x.files.length) out.push(`Contracts and examples: ${x.files.join(', ')}.`, '');
    for (const [key,body] of Object.entries(x.cases ?? {})) out.push(`### ${key}`,'',body.replace(/<([^>]+)>/g,'`<$1>`'),'');
    out.push(`Covers: ${x.covers.join(', ')}.`, '');
  }
  if (element) {
    const operation = c.add.some(x => id(x)===element) ? 'Add' : c.remove.some(x => id(x)===element) ? 'Remove' :
      c.modify.some(x => id(x.base)===element) ? 'Modify' : c.preserve.some(x => id(x)===element) ? 'Protect' :
      c.unchangedScope.some(x => id(x)===element) ? 'In scope, definition unchanged' : 'Context only';
    out.push(`**${operation}:** ${element}`, '');
    for (const [label,v] of [['Before',base],['After',to]]) {
      const x = v.element;
      out.push(`## ${label}`, '',x ? `${x.description} (${v.pointers[element]})` : 'Absent.', '');
      if (!x) continue;
      if (x.interfaces) for (const f of x.interfaces) out.push(bullet(`${f['unique-id']}: ${f.url}`));
      for (const [name,link] of Object.entries(v.connections)) {
        if (!x.transitions) out.push(bullet(`${name}: ${end(link.source)} → ${end(link.destination)}`));
      }
      for (const step of v.flows[element] ?? []) out.push(bullet(`${step.id}: ${end(step.from)} → ${end(step.to)}. ${step.description}`));
      for (const g of v.containers) if (g.members.includes(element)) out.push(bullet(`Part of ${g.container} via ${g.id}.`));
      const group = x['relationship-type']?.['composed-of'];
      if (group) out.push(bullet(`${group.container} contains ${group.nodes.join(', ')}.`));
      if (v.affectedFlows.length) out.push(bullet(`Flows using these connections: ${v.affectedFlows.join(', ')}.`));
      out.push('');
    }
    const related = Object.keys(checks).filter(k => checks[k].related);
    out.push('Direct check references: '+(related.map(k => `\`--check ${k}\``).join(', ') || 'none. Inspect the surrounding flows and checks.'),'');
  } else {
    out.push(check ? '## Changes near this check' : '## Complete step', '',
      `Add ${c.add.length}, modify ${c.modify.length}, remove ${c.remove.length}. Keep unselected fields unchanged.`, '');
    for (const g of to.containers) {
      const members = g.members.filter(n => c.add.includes('to:node:'+n));
      if (members.length) out.push(bullet(`Inside ${g.container}: add ${members.join(', ')}.`));
    }
    for (const kind of ['node','relationship','flow']) {
      const additions = c.add.filter(ref => ref.startsWith('to:'+kind+':'));
      if (kind === 'node') {
        for (const n of additions.map(id)) if (!to.containers.some(g => g.members.includes(n))) out.push(bullet(`Add ${n} outside the listed groups.`));
      } else if (additions.length) out.push(bullet(`Add ${kind}s: ${list(additions)}.`));
    }
    if (c.remove.length) out.push(bullet(`Remove: ${list(c.remove)}.`));
    for (const m of c.modify) out.push(bullet(`Change ${id(m.base)}: ${m.fields.join(', ')}.`));
    if (c.unchangedScope.length) out.push(bullet(`In implementation scope with unchanged definitions: ${list(c.unchangedScope)}.`));
    out.push(bullet(`Protect across the step: ${list(c.preserve)}.`),'');
    const routes = Object.entries(to.flows).filter(([k]) => check || c.add.some(x => id(x)===k) || c.modify.some(m => id(m.base)===k));
    if (routes.length) out.push('## Flow order', '');
    for (const [name,steps] of routes) {
      if (base.flows[name]) out.push(bullet(`${name} before: ${path(base.flows[name])}.`));
      out.push(bullet(`${name} after: ${path(steps)}.`));
    }
    if (check && Object.keys(to.connections).length) {
      out.push('','## Destination connections','');
      for (const [name,link] of Object.entries(to.connections)) out.push(bullet(`${name}: ${end(link.source)} → ${end(link.destination)}`));
    }
    out.push('');
  }
  const controls = [...to.controls.map(x => ['Target',x]),...base.controls.filter(x => !to.controls.some(y => y.owner===x.owner && y.name===x.name && JSON.stringify(y.requirement)===JSON.stringify(x.requirement))).map(x => ['Source',x])];
  if (controls.length) {
    out.push('## Controls to check', '');
    for (const [side,{owner,name,requirement}] of controls) out.push(bullet(`${side} · ${owner} / ${name}: ${requirement.config.description}`));
    out.push('');
  }
  if (!element && !check) {
    out.push('## Evidence still required', '');
    for (const [key,x] of Object.entries(checks)) {
      if (x.phase === 'before') continue;
      const title = x.caseNames.length ? `\`--check ${key}\` (${x.caseNames.length} cases)` : key;
      out.push(bullet(`**${title}**: ${x.clause ?? ''} ${x.expect}`.replace('  ',' ')));
    }
    out.push('');
  }
  if (!element && (!check || check === 'release')) out.push(`**Rollback:** ${ctx.rollback}`, '');
  if (source) {
    const files = [...new Set(Object.values(source.paths).flat())];
    out.push('## Source entry points', '',...(files.length ? files.map(f => bullet('`'+f+'`')) : ['No mapped source counterpart. Trace the callers.']), '',
      'See source-index.json for the ID mapping.', '');
  }
  out.push(`Use \`./calm context --intent ${intent}\` with \`--check NAME\` for the contract or \`--element ID\` for both sides. Add \`--json\` for pointers and evidence requirements.`);
  return out.join('\n');
}
try {
  const {values,positionals} = parseArgs({allowPositionals:true,options:{intent:{type:'string'},element:{type:'string'},check:{type:'string'},json:{type:'boolean'},help:{type:'boolean',short:'h'}}});
  if (values.help) console.log(usage);
  else {
    if (positionals.length !== 1 || positionals[0] !== 'context' || !values.intent || values.check === '' || values.element === '') throw Error(usage);
    const ctx = resolveIntent(values.intent,values);
    console.log(values.json ? JSON.stringify(ctx,null,2) : markdown(ctx));
  }
} catch (e) {
  console.error('calm context: '+e.message);
  process.exitCode = 1;
}
