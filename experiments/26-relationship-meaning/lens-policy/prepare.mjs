// Generate a proposed controlled revision without editing the frozen wave-two packet.
import { readFileSync,writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { chdir } from 'node:process';
chdir(import.meta.dirname);
const read=path=>JSON.parse(readFileSync(path));
const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const save=(path,value)=>writeFileSync(path,JSON.stringify(value,null,2)+'\n');
const node=(id,type='service',name=id)=>({'unique-id':id,'node-type':type,name,description:id});
const rel=(id,type)=>({'unique-id':id,'relationship-type':type});
const call=(from,to)=>rel('lookup',{connects:{source:{node:from},destination:{node:to}}});
const quote=node('quote','service','Quote engine'), rates=node('rates','service','Rates API');
const asset=node('prices','data-asset'),db=node('db','database');
const composition=rel('includes',{'composed-of':{container:'bank',nodes:['rates']}});
const system=node('bank','system');
const cases={};
const edge=(type,source,target,relationship='lookup')=>({type,source,target,relationship});
function example(id,view,nodes,relationships,edges,extra={}){
  cases[id]={given:{view,document:{$schema:'https://calm.finos.org/release/1.4/meta/calm.json',nodes,relationships}},expect:{edges,...extra}};
}
for(const view of ['layered','application']){
  example('call-'+view,view,[quote,rates],[call('quote','rates')],[edge('Serving','rates','quote')]);
  example('reverse-'+view,view,[quote,rates],[call('rates','quote')],[edge('Serving','quote','rates')]);
  example('removed-'+view,view,[quote,rates],[],[],{visible:['quote','rates']});
  example('asset-'+view,view,[quote,asset],[call('quote','prices')],[edge('Access','quote','prices')]);
  example('asset-first-'+view,view,[quote,asset],[call('prices','quote')],[edge('Access','quote','prices')]);
}
example('same-label','layered',[node('x','service','Rates'),node('y','service','Rates')],[call('x','y')],[edge('Serving','y','x')]);
example('database','layered',[quote,db],[call('quote','db')],[edge('Serving','db','quote')]);
example('actor','layered',[node('actor','actor'),quote,rates],[rel('use',{interacts:{actor:'actor',nodes:['quote','rates']}})],
  [edge('Serving','rates','actor','use'),edge('Serving','quote','actor','use')]);
example('deployment','layered',[node('cluster','network'),quote],[rel('place',{'deployed-in':{container:'cluster',nodes:['quote']}})],
  [edge('Assignment','cluster','quote','place')]);
example('composition','layered',[system,rates],[composition],[edge('Composition','bank','rates','includes')]);
example('nested','application',[system,rates,quote],[composition,call('quote','bank')],[edge('Serving','bank','quote')],{group:{parent:'bank',child:'rates'}});
const spec={id:'layers-meaning/v1',clauses:{
  serving:'For a service call the provider serves the caller. A database is infrastructure providing a service, not a data object. An interaction can have multiple providers.',
  access:'For a service connected to a data asset, Access points to the asset regardless of input order.',
  structure:'In layered view represent containment and deployment as Composition and Assignment from the container. In application view group composed application elements and retain their outside connections.',
  identity:'In these small examples each projected edge identifies its original relationship and both ends identify their CALM elements. Names and drawing IDs are not identities.'},cases};
save('layers.spec.json',spec);
const architecture=read('../extensions-next/calm/2-lenses.architecture.json');
const route=architecture.relationships.find(r=>r['unique-id']==='proxy-to-ea-layers');
const config={'control-id':'LAYERS-01',name:'Preserve the meaning of the projected model',
  description:'The Layers reply must preserve the roles of the participants and the source CALM identities under the agreed view mapping.',
  profile:spec.id,examples:'layers.spec.json','examples-sha256':digest('layers.spec.json')};
route.controls={'layers-meaning':{description:'On the Layers response, check the graph before rendering it.',
  requirements:[{'requirement-url':read('layers.requirement.json').$id,config}]}};
save('hub.architecture.json',architecture);
save('repair.intent.json',{$schema:read('schemas/change-intent.decorator.standard.json').$id,
  'unique-id':'repair-layers-projection',type:'change-intent','target-type':['architecture'],target:['hub.architecture.json'],
  'applies-to':['ea-layers','proxy-to-ea-layers'],data:{'baseline-sha256':digest('hub.architecture.json'),
    spec:{id:spec.id,uri:config.examples,sha256:config['examples-sha256'],clauses:Object.keys(spec.clauses).map(k=>'#/clauses/'+k)},
    intent:'maintain',environment:'isolated-hub-replay',modify:['ea-layers'],preserve:['proxy-to-ea-layers'],add:[],requires:[],
    verify:{control:'layers-meaning',...cases['call-layered']}}});
save('urls.json',{[read('layers.requirement.json').$id]:'layers.requirement.json'});
