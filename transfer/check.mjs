import {here,load,read,save,paths,filename} from './study.mjs';
import {mkdtempSync,rmSync,copyFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const sorted=a=>a.slice().sort();
const root='calm-hub/target/classes';
const entries=['rest','mcp','counts','read','export','alerts','mirror'];
const targets={archive:entries,projection:['rest','mcp','digest','alerts'],window:['rest','mcp','mirror'],github:entries};
const rows=[];
for(const p of load('allocation.json')){
  const {tag}=p;
  const dir=mkdtempSync('.amp/in/orb-backup/score-');
  try{
    copyFileSync(here+tag+'-Bridge.java.txt',dir+'/Bridge.java');copyFileSync(here+'Probe.java.txt',dir+'/Probe.java');
    execFileSync('javac',['-proc:none','--release','21','-cp',root,dir+'/Bridge.java',dir+'/Probe.java']);
    const data=execFileSync('java',['-cp',dir+':'+root,'Probe'],{encoding:'utf8',timeout:10000}).trim().split('\n');
    assert.equal(data.length,84);
    const failed=data.map(s=>s.split('\t')).filter(a=>a[3]!=='true').map(([name,expected,actual])=>({name,expected,actual}));
    const impact=JSON.parse(read(tag+'-impact.json.txt'));
    const misses=Object.keys(targets).filter(k=>JSON.stringify(sorted(impact[k]))!==JSON.stringify(sorted(targets[k])));
    rows.push({...p,n:data.length,failed,misses});
    console.log(tag,p.id,failed,misses);
  }finally{rmSync(dir,{recursive:true,force:true})}
}
const graphs=[];
for(const p of paths.filter(p=>['index','calm'].includes(p.arm))) for(let t=0;t<=7;t++){
  const text=read(filename(p,t));
  const base='rest-lists rest-search mcp-lists mcp-search counts-store read-store lists-store store-mongo store-nitrite';
  const target=t===4||t>=6?'projection':'index';
  const expected=(base+(t>0?` archive-store counts-archive lists-archive search-${target} ${target}-mongo ${target}-nitrite`:' search-store')+(t>=2?' read-archive':'')+(t>=3?' store-github export-lists':'')+(t===4||t>=6?' digest-projection':'')+(t>=5?` alerts-read alerts-${target}`:'')+(t===7?' mirror-lists mirror-window rest-window mcp-window':'')).split(' ');
  const dependencies=p.arm==='index'?[...text.matchAll(/^\| ([a-z]+) \| ([a-z]+) \|$/gm)].map(([,a,b])=>a+'-'+b):JSON.parse(text).relationships.map(r=>{const c=r['relationship-type'].connects;return c.source.node+'-'+c.destination.node});
  const nodes=p.arm==='index'?[...text.matchAll(/^- ([a-z]+) \[(entry|part)\]:/gm)].map(([,a,b])=>[a,b]):JSON.parse(text).nodes.map(n=>[n['unique-id'],n.metadata.kind]);
  const wantNodes=[...new Set(expected.flatMap(e=>e.split('-')))];
  const mislabelled=nodes.filter(([node,kind])=>kind!==([...entries,'digest'].includes(node)?'entry':'part'));
  const same=JSON.stringify(sorted(dependencies))===JSON.stringify(sorted(expected))&&JSON.stringify(sorted(nodes.map(n=>n[0])))===JSON.stringify(sorted(wantNodes))&&!mislabelled.length;
  graphs.push({id:p.id,t,same,mislabelled,extra:dependencies.filter(k=>!expected.includes(k)),missing:expected.filter(k=>!dependencies.includes(k)),n:dependencies.length});
}
console.log('Unexpected graphs:',graphs.filter(g=>!g.same));
const scores={rows,targets,graphs};
if(process.argv.includes('--save'))save('checks.json',scores);else assert.deepEqual(scores,load('checks.json'));
