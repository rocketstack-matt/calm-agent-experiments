// Check the compiled public operation, independently of each agent's tests.
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {cases,output} from './prepare.mjs';
const dir=dirname(fileURLToPath(import.meta.url));
const registry={
  hub:['client','hub','VERSION-01','ordered-version-read',0,'shared/src/hub/calm-hub-client.ts'],
  flow:['reporter','models','IDENTITY-01','flow-accounting',1,'calm-models/src/diff/diff.ts']
};
export function binding(task,doc,root){
  const [src,dst,id,key,side,entry]=registry[task];
  const [r]=doc.relationships,edge=r['relationship-type'].connects;
  const ids=[edge.source.node,edge.destination.node];
  const paths=ids.map(name=>doc.nodes.find(n=>n['unique-id']===name)?.metadata.source);
  const controls=Object.values(r.controls).flatMap(c=>c.requirements.map(q=>q.config));
  const config=controls[0];
  if(doc.relationships.length!==1||doc.nodes.length!==2||controls.length!==1||config['control-id']!==id||config.check!==key||ids[0]!==src||ids[1]!==dst||paths[side]!==entry||
    [...paths,config.reference].some(p=>!p||!existsSync(join(root,p))))throw Error('Incomplete or unexpected binding');
  return {entry,probe:{'ordered-version-read':latest,'flow-accounting':accounting}[config.check]};
}
const check=(name,expected,actual)=>({name,expected,actual,pass:isDeepStrictEqual(actual,expected)});
async function latest({CalmHubClient}){
  const rows=[];
  for(const [name,list,expected,type='architectures',pin] of [
    ['Release then draft',['1.0.0','2.0.0-SNAPSHOT'],'1.0.0'],
    ['Interleaved pattern',['1.0.0','1.1.0-SNAPSHOT','1.2.0','3.0.0-SNAPSHOT'],'1.2.0','patterns'],
    ['Draft only',['1.0.0-SNAPSHOT','2.0.0-SNAPSHOT'],'2.0.0-SNAPSHOT'],
    ['Two releases',['1.2.0','1.10.0'],'1.10.0'],
    ['Git order',['ffaa88e','193aaef','002caf1'],'002caf1'],
    ['Empty list',[],404],
    ['Explicit draft',['1.0.0','1.1.0-SNAPSHOT'],'1.1.0-SNAPSHOT','patterns','1.1.0-SNAPSHOT'],
    ['List unavailable',null,503]
  ]){
    const prefix=`/calm/namespaces/review/${type}/alpha/versions`,calls=[];
    const client=new CalmHubClient({}, {async get(path){
      calls.push(path);
      if(path===prefix&&list!==null)return {data:{values:[...list]}};
      if(list?.includes(path.slice(prefix.length+1))&&path.startsWith(prefix+'/'))return {data:{value:path.slice(prefix.length+1)}};
      const status=path===prefix?503:404;
      throw {isAxiosError:true,status,response:{status,data:'Unavailable'}};
    }});
    let result;
    try{result=(await (pin?client.getMappedResourceByVersion('review','alpha',pin,type):client.getMappedResourceLatestVersion('review','alpha',type))).value??'No value';}
    catch(e){result=e.status??e.message;}
    const paths=[...(!pin?[prefix]:[]),...(typeof expected==='string'?[prefix+'/'+expected]:[])];
    rows.push({...check(name,{result:expected,paths},{result,paths:calls}),input:{type,list,pin}});
  }
  return rows;
}
function accounting({diffArchitectures}){
  const flow=(id,name,description=name)=>({...id&&{'unique-id':id},name,description,transitions:[{'relationship-unique-id':'r','sequence-number':1,description:'Send'}]});
  const a=flow('f','first'),b=flow('f','second'),x=flow('f','first','edit'),y=flow('f','second','edit'),c=flow('g','other'),z=flow('g','other','edit'),m=flow(null,'absent');
  const rows=[];
  for(const [name,before,after,invalid=[],modified=[],same=[],added=[],removed=[]] of [
    ['Edit first collision',[a,b],[x,b],[a,b,x,b]],
    ['Edit last collision',[a,b],[a,y],[a,b,a,y]],
    ['Reverse collision',[b,a],[b,x],[b,a,b,x]],
    ['Collision before only',[a,b],[x],[a,b,x]],
    ['Collision after only',[a],[y,x],[a,y,x]],
    ['Separate valid edit',[a,b,c],[x,b,z],[a,b,x,b],[[c,z]]],
    ['Unique edit',[a,c],[x,c],[],[[a,x]],[c]],
    ['Add and remove',[a],[c],[],[],[],[c],[a]],
    ['Key reordering',[a],[Object.fromEntries(Object.entries(a).reverse())],[],[],[a]],
    ['Missing ID',[m],[c],[m],[],[],[c]]
  ]){
    const arch=flows=>({nodes:[],relationships:[],flows});
    const ids=items=>items?.map(f=>`${f.name}:${f.description}`).sort();
    const summary=(bad,pairs,stable,plus,minus)=>({invalid:ids(bad),modified:pairs?.map(([old,next])=>`${old.name}:${old.description} → ${next.name}:${next.description}`).sort(),same:ids(stable),added:ids(plus),removed:ids(minus)});
    const expected=summary(invalid,modified,same,added,removed);
    let actual;
    try{const r=diffArchitectures(arch(structuredClone(before)),arch(structuredClone(after)));
      actual=summary(r.invalidItems?.flows??[],r.flowsModified?.map(v=>[v.original,v.updated]),r.flowsSame,r.flowsAdded,r.flowsRemoved);
    }catch(e){actual={error:e.message}}
    rows.push({...check(name,expected,actual),input:{before,after}});
  }
  return rows;
}
export async function probe(task,run){
  const root=join(output,task,run);
  const doc=JSON.parse(readFileSync(join(dir,cases[task].model+'.architecture.json')));
  const {entry,probe}=binding(task,doc,root);
  const file=join(root,entry);
  const js=buildSync({entryPoints:[file],platform:'node',format:'cjs',bundle:true,packages:'external',write:false}).outputFiles[0].text;
  const module={exports:{}};
  new Function('module','exports','require',js)(module,module.exports,createRequire(file));
  return probe(module.exports);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  for(const task of Object.keys(cases))for(const id of process.argv.slice(2)){
    const rows=await probe(task,id);console.log(task,id,rows.map(r=>[r.name,r.pass]));
  }
}
