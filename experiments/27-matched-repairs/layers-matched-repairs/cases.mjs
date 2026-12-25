import {writeFileSync} from 'node:fs';
const types={merchant:'service',stock:'service',fund:'service',warehouse:'database',region:'network',ledger:'data-asset',staff:'actor',desk:'system',bank:'system', 'a:b':'service',a:'service','b:c':'service',c:'service'};
const relationship=(id,rule)=>({'unique-id':id,description:'Record '+id,'relationship-type':rule});
const call=(id,a,b)=>relationship(id,{connects:{source:{node:a},destination:{node:b}}});
const use=(id,...nodes)=>relationship(id,{interacts:{actor:'staff',nodes}});
const parts=(id,container,...nodes)=>relationship(id,{'composed-of':{container,nodes}});
const deploy=(id,...nodes)=>relationship(id,{'deployed-in':{container:'region',nodes}});
function test(view,nodes,relationships,edges,group){
 const document={$schema:'https://calm.finos.org/release/1.4/meta/calm.json',nodes:nodes.map(id=>({'unique-id':id,name:'Shared name',description:id,'node-type':types[id]})),relationships};
 return {given:{view,document},expect:{edges:edges.map(([type,source,target,relationship])=>({type,source,target,relationship})),...(group?{group}:{}),elements:nodes}};
}
const l='layered',a='application',s='Serving',x='Access',c='Composition',d='Assignment';
const unseen={},next={};
for(const v of [l,a]){
 unseen['opposite-'+v]=test(v,['stock','merchant'],[call('s1','merchant','stock'),call('s2','stock','merchant')],[[s,'stock','merchant','s1'],[s,'merchant','stock','s2']]);
 unseen['data-'+v]=test(v,['fund','ledger','merchant'],[call('get','ledger','merchant'),call('put','fund','ledger')],[[x,'merchant','ledger','get'],[x,'fund','ledger','put']]);
 unseen['mixed-'+v]=test(v,['ledger','stock','merchant'],[call('ask','merchant','stock'),call('read','ledger','stock')],[[s,'stock','merchant','ask'],[x,'stock','ledger','read']]);
 next['opposite-'+v]=test(v,['stock','merchant'],[call('z','merchant','stock'),call('other','stock','merchant'),call('a','merchant','stock')],[[s,'stock','merchant',['z','a']],[s,'merchant','stock',['other']]]);
 next['asset-'+v]=test(v,['ledger','stock'],[call('write','stock','ledger'),call('read','ledger','stock')],[[x,'stock','ledger',['write','read']]]);
}
unseen.database=test(l,['merchant','warehouse','stock'],[call('a','warehouse','stock'),call('b','merchant','warehouse')],[[s,'stock','warehouse','a'],[s,'warehouse','merchant','b']]);
unseen.actor=test(l,['staff','stock','merchant','fund'],[use('u','stock','merchant','fund'),call('p','fund','stock')],[[s,'stock','staff','u'],[s,'merchant','staff','u'],[s,'fund','staff','u'],[s,'stock','fund','p']]);
unseen.place=test(l,['region','warehouse','stock','merchant'],[deploy('rack','stock','merchant','warehouse'),call('query','stock','warehouse')],[[d,'region','stock','rack'],[d,'region','merchant','rack'],[d,'region','warehouse','rack'],[s,'warehouse','stock','query']]);
unseen.contains=test(l,['desk','merchant','stock'],[parts('inside','desk','merchant','stock'),call('check','stock','merchant')],[[c,'desk','merchant','inside'],[c,'desk','stock','inside'],[s,'merchant','stock','check']]);
unseen.intoGroup=test(a,['desk','fund','merchant'],[parts('unit','desk','fund'),call('pull','desk','merchant')],[[s,'merchant','desk','pull']]);
unseen.twoGroups=test(a,['desk','merchant','stock','bank'],[parts('one','desk','merchant'),parts('two','bank','stock'),call('join','desk','bank'),call('other','merchant','stock')],[[s,'bank','desk','join'],[s,'stock','merchant','other']],{parent:'bank',child:'stock'});
next.kinds=test(l,['desk','stock'],[parts('part','desk','stock'),call('ask','stock','desk'),call('ask2','stock','desk')],[[c,'desk','stock',['part']],[s,'desk','stock',['ask','ask2']]]);
next.group=test(a,['desk','stock','fund'],[parts('part','desk','stock'),call('v2','fund','desk'),call('v1','fund','desk')],[[s,'desk','fund',['v2','v1']]],{parent:'desk',child:'stock'});
next.fan=test(l,['staff','stock','merchant'],[use('pay','merchant','stock'),use('sign','stock')],[[s,'stock','staff',['pay','sign']],[s,'merchant','staff',['pay']]]);
next.separators=test(l,['a:b','a','b:c','c'],[call('red','c','a:b'),call('blue','b:c','a'),call('orange','c','a:b')],[[s,'a:b','c',['red','orange']],[s,'a','b:c',['blue']]]);
for(const n of [32,33,65]){
 const ids=Array.from({length:n},(_,i)=>'rel-'+(n-i));
 next['limit'+n]=test(n===33?l:a,['stock','fund'],ids.map(id=>call(id,'stock','fund')),Array.from({length:Math.ceil(n/32)},(_,i)=>[s,'fund','stock',ids.slice(i*32,i*32+32)]));
}
writeFileSync('holdouts.json',JSON.stringify({unseen,next},null,2)+'\n');
