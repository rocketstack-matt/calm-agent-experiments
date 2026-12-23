// A proposal made after the coding trials. It does not change the two scored editions.
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {books} from './setup.mjs';
import {render,parse,query} from '../hub/design.mjs';
const g=books(2).b;
g.rules.push({id:'D18',node:'rest',state:'live',text:'A new paged namespace list using NamespaceResourceSummary must inherit archive marking from the shared list policy or require an explicit choice at compile time. An old call must never silently include an unmarked archived row. Check: NextList.java.'});
const calm=render(g,'calm',3);
const guide=render(g,'guide',3).replace('Hub preview · proposed month','Hub discovery · candidate revision');
for(const [name,text,format] of [['candidate.architecture.json',calm,'calm'],['candidate.md',guide,'guide']]){
  const parsed=parse(text,format);
  assert.deepEqual(parsed,g);
  for(const n of g.nodes.filter(n=>n.kind==='entry'))assert.equal(query(parsed,[n.id]).includes('D18 rest:'),n.id==='rest');
  writeFileSync(new URL(name,import.meta.url),text);
}
