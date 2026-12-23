// Compare saved Java evidence against each version of the decision. Do not run commands from a document.
import assert from 'node:assert/strict';
import {read} from './setup.mjs';
import {parse} from '../hub/design.mjs';

const json=file=>JSON.parse(read(file+'.json'));
const doc=json('proposal.architecture'),guide=read('proposal.md');
const graph=parse(guide,'guide');
assert.deepEqual(graph,parse(JSON.stringify(doc),'calm'));
const rule=graph.rules.find(r=>r.id==='D18'&&r.node==='rest'&&r.state==='live');
assert(rule);
const config=doc.nodes.find(n=>n['unique-id']===rule.node).controls['decision-d18'].requirements[0].config;
assert.equal(config['control-id'],rule.id);
const checks={'NextList.java':'paged','NextUnpaged.java':'unpaged'};
const fromGuide=[...guide.matchAll(/^\| D18 \| (\S+) \| (\S+) \|$/gm)].map(m=>m.slice(1));
const fromCalm=config.checks.map(test=>[test,config.accept]);
assert.deepEqual(fromGuide,fromCalm);
assert.deepEqual(fromCalm.map(([test])=>test),Object.keys(checks));
assert.equal(config.accept,'automatic');
function judge(row,targets){
  const values=targets.map(([test,accept])=>{
    const outcome=row[checks[test]]?.outcome;
    if(!['compile','silent','automatic'].includes(outcome))return 'incomplete';
    return outcome===accept?'pass':'review';
  });
  return values.includes('incomplete')?'incomplete':values.includes('review')?'review':'pass';
}
const [parent,merged,...rows]=json('callers');
assert.equal(judge(parent,fromCalm),'review');
assert.equal(judge(merged,fromCalm),'pass');
assert.equal(judge({paged:merged.paged},fromCalm),'incomplete');
assert.equal(judge({paged:merged.paged,unpaged:parent.unpaged},fromCalm),'review');
const results=[parent,merged,...rows].map(row=>{
  const calm=judge(row,fromCalm),guide=judge(row,fromGuide);
  assert.equal(calm,guide);
  return {id:row.id,calm,guide};
});
console.log(JSON.stringify({rule:rule.text,checks:fromCalm,results},null,2));
