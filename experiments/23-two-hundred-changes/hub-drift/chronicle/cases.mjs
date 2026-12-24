import assert from 'node:assert/strict';
import {tickets,combined} from './tickets.mjs';

// Expected outputs are examples, not the result of a reference implementation.
export function probes(step){
  const rows=[];
  function probe(name,facts,x,output,fixtures={},calls=[]){
    rows.push({name,facts,x,output,fixtures,calls});
  }
  if(step==='025'){
    probe('read-only image defaults',['016','010','021'],{folders:['building-blocks','standards','standard-nodes','patterns']},
      {origin:'https://hub.calm.finos.org',timeline:'1.3',folders:['standards','standard-nodes']});
    probe('operator origin',['016','010','021'],{override:'https://design.example.org',folders:['standards','controls']},
      {origin:'https://design.example.org',timeline:'1.3',folders:['standards']});
  }
  if(step==='050'){
    const controls=[{id:'a',domain:'closed',namespace:'open'},{id:'b',domain:null,namespace:null},{id:'c',domain:'open',namespace:'closed'},{id:'d',domain:'open',namespace:'open'}];
    const fixtures={controls:{'':controls},domain:{open:true,closed:false},namespace:{open:true,closed:false}};
    probe('domain permission before limit',['042'],{mode:'mongo',limit:1},['c'],fixtures,[['controls'],['domain','closed'],['domain','open']]);
    probe('embedded store',['042'],{mode:'standalone',limit:4},['c','d'],fixtures,[['controls'],['domain','closed'],['domain','open']]);
    probe('registry namespace',['042'],{mode:'github',limit:4},['a','d'],fixtures,[['controls'],['namespace','closed'],['namespace','open']]);
  }
  if(step==='075'){
    const namespace='group.team.api',yes={exists:{[namespace]:true}};
    probe('unregistered namespace',['068'],{namespace},{status:404},{exists:{[namespace]:false}},[['exists',namespace]]);
    probe('no applicable mapping',['067','068'],{namespace},{status:204},{...yes,defaultAt:{[namespace]:null,'group.team':null,group:null}},[['exists',namespace],['defaultAt',namespace],['defaultAt','group.team'],['defaultAt','group']]);
    probe('closest working default',['067'],{namespace},{status:200,source:'group.team',value:'a'},{...yes,defaultAt:{[namespace]:null,'group.team':'a',group:'b'}},[['exists',namespace],['defaultAt',namespace],['defaultAt','group.team']]);
    probe('local beats parent',['067'],{namespace},{status:200,source:namespace,value:'c'},{...yes,defaultAt:{[namespace]:'c','group.team':'a'}},[['exists',namespace],['defaultAt',namespace]]);
  }
  if(step==='100'){
    const query='shop',hidden={id:'a',namespace:'team.b'},visible={id:'b',namespace:'team.a'},other={id:'c'};
    const page=results=>({provider:{shop:{results,next:'cursor'}},canRead:{'team.b':false,'team.a':true}});
    probe('mixed page',['097'],{query},{ids:['b','c'],next:'cursor'},page([hidden,visible,other]),[['provider',query],['canRead','team.b'],['canRead','team.a']]);
    probe('nonempty provider page entirely hidden',['097'],{query},{ids:[]},page([hidden]),[['provider',query],['canRead','team.b']]);
    probe('already empty page retains cursor',['097'],{query},{ids:[],next:'cursor'},page([]),[['provider',query]]);
    probe('no namespace to check',['097'],{query},{ids:['c']},{provider:{shop:{results:[other]}}},[['provider',query]]);
  }
  if(step==='125'){
    const a={key:'one',path:'north',variant:''},b={key:'two',path:'',variant:''},c={key:'three',path:'north',variant:'red'},d={key:'four',path:'',variant:'red'};
    const lookup=(name,tags,files,answer)=>probe(name,['108','110'],{stem:'book',...tags},answer,{files:{book:files}},[['files','book']]);
    lookup('unique tagged entry',{},[c],'three');
    lookup('untagged entry among several',{},[a,b,c,d],'two');
    lookup('only variant omitted',{path:'north'},[c,b,a],'one');
    lookup('only path omitted',{variant:'red'},[a,c,d],'four');
    lookup('neither resolves ambiguity',{},[a,c,d],null);
    lookup('empty is explicit',{path:''},[a],null);
    lookup('no matches',{variant:'blue'},[d,b],null);
  }
  const arch='/api/calm/namespaces/trade/architectures/6',ver=arch+'/versions/1-2-0',pattern='/api/calm/namespaces/trade/patterns/6/versions/1-2-0';
  if(step==='150'||step in combined){
    const checkpoint=step==='150',id=42,fixtures={versions:{42:[{id:1,archived:false,parentArchived:true},{id:2,archived:true,parentArchived:false},{id:3,archived:false,parentArchived:false},{id:4,archived:false,parentArchived:false}]}};
    const x={op:'versions',id,...(checkpoint?{offset:0,limit:4}:{})};
    probe('inherited and explicit archive',['130','133','137'],{...x,includeArchived:true},[{id:1,archived:true},{id:2,archived:true},{id:3},{id:4}],fixtures,[['versions',id]]);
    probe('active by default',['130','133'],x,[{id:3},{id:4}],fixtures,[['versions',id]]);
    if(checkpoint)probe('page after visibility',['133'],{...x,offset:1,limit:1},[{id:4}],fixtures,[['versions',id]]);
    if(!checkpoint){
      const redirected=Number(step)>=139;
      for(const tab of ['diagram','decorators','deployments','details']){
        const legacy=['deployments','decorators'].includes(tab);
        probe('tab '+tab,[redirected?'139':'061'],{op:'tab',tab},legacy?(redirected?{tab:'diagram'}:tab==='deployments'?{tab:'decorators',filter:'deployment'}:{tab}):{tab});
      }
      if(Number(step)>=138){
        for(const [width,height,answer] of [[2000,100,0.05],[30,200,0.25],[80,20,1]])probe('fit '+width,['138'],{op:'fit',content:{width,height},pane:{width:100,height:50}},answer);
      }
    }
    const expanded=Number(step)>=140;
    const exact={[arch]:['A'],[ver]:['B','C'],[pattern]:['D'],'/api/calm/namespaces/trade/patterns/6':['E']};
    for(const [label,target,expected] of [['version',ver,expanded?['B','C','A']:['B','C']],['bare',arch,['A']],['pattern',pattern,['D']]]){
      const calls=[['exact',target]];
      if(target===ver&&expanded)calls.push(['exact',arch]);
      probe(label+' target',[expanded?'140':'base'],{op:'decorators',target},expected,{exact},calls);
    }
  }
  if(step==='175'){
    const history={name:'private.txt',type:'text/plain',size:2},file={...history,bytes:'QUI='};
    const status={kind:'status',value:'Looking up…'},text=value=>({kind:'text',value});
    for(const [name,events,reply] of [['separate progress',[status,text('A'),text(' B')],'A B'],['no progress',[text('done')],'done'],['no answer text',[status],'']]){
      probe(name,['169','171'],{file,events},{history,reply},{send:{},audit:{}},[['send',file],['audit',{type:'text/plain',size:2}]]);
    }
  }
  if(step==='200'){
    const findings=[{subject:ver,message:'Policy'}];
    probe('writer keeps finding subject',['195'],{op:'new',target:ver,findings},{target:ver,findings});
    for(const [label,values,answer] of [['missing',undefined,true],['empty',[],true],['legacy',[ver],true],['node',['payments'],false],['mixed',[ver,'payments'],false],['other version',[ver+'1'],false]]){
      probe('reader '+label,['195'],{op:'read',item:{target:ver,...(values?{'applies-to':values}:{})}},answer);
    }
  }
  assert(rows.length,step);
  return rows;
}
if(process.argv[1]===import.meta.filename){
  for(const step of [...Object.keys(tickets),...Object.keys(combined)].sort())console.log(step,probes(step).length);
}
