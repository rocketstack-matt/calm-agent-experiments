import { read, spec, judge } from './check.mjs';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const data = {};
for (const key of ['call-layered', 'asset-first-layered', 'database']) {
  const test = spec.cases[key];
  const connection = test.given.document.relationships[0]['relationship-type'].connects;
  function edge(name) {
    const reply = read(`results/${name}.json`).responses[key];
    assert.ok(reply.valid && reply.status === 200);
    const {nodes,edges} = reply.data.graph;
    assert.equal(edges.length, 1);
    const {source,target,tags} = edges[0];
    const id = end => nodes.find(n => n.id === end).calm[0];
    return [id(source),tags[0],id(target),judge(test,reply).length === 0];
  }
  assert.deepEqual(edge('C'),edge('E'));
  assert.deepEqual(edge('A'),edge('F'));
  assert.ok(edge('reference')[3]);
  data[key] = [[connection.source.node,'connects',connection.destination.node], edge('reference'),edge('C'),edge('F')];
}
const template=readFileSync(new URL('diagram.template.html',import.meta.url),'utf8');
writeFileSync(new URL('compare.html',import.meta.url), template.replace('/*EVIDENCE*/null',JSON.stringify(data)));
