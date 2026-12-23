// Follow-up only. Neither of these documents was an input to the coding trials.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {parse,query,render} from '../hub/design.mjs';
import {read} from './setup.mjs';

const graph=parse(read('with.md'),'guide');
const rule=graph.rules.find(r=>r.id==='D18');
rule.text='Keep both paged and unpaged namespace summary calls compatible. The shared list policy marks each included archived NamespaceResourceSummary with archived: true. Existing callers must get the flag without opting in to a separate marking step. Keep the D17 exceptions.';
const checks=['NextList.java','NextUnpaged.java'];
const doc=JSON.parse(render(graph,'calm',4));
const config=doc.nodes.find(n=>n['unique-id']==='rest').controls['decision-d18'].requirements[0].config;
Object.assign(config,{checks,accept:'automatic'});
const calm=JSON.stringify(doc,null,2)+'\n';
const guide=render(graph,'guide',4).replace('Hub preview · proposed month','Hub discovery · candidate revision')+
  '\n## Checks\n\n| Decision | Caller | Accept |\n| --- | --- | --- |\n'+checks.map(test=>`| D18 | ${test} | automatic |\n`).join('');
for(const [name,text,format] of [['proposal.architecture.json',calm,'calm'],['proposal.md',guide,'guide']]){
  assert.deepEqual(parse(text,format),graph);
  for(const n of graph.nodes)assert.equal(query(graph,[n.id]).includes('D18 rest:'),n.id==='rest');
  writeFileSync(new URL(name,import.meta.url),text);
}
