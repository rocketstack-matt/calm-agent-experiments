import {execFileSync,spawnSync} from 'node:child_process';
import {writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {createRequire} from 'node:module';
import {buildSync} from 'esbuild';
import ts from 'typescript';
import {domain,client,javaRoot,read} from './later.mjs';
const javaCases=[
  ['Release then draft',['1.0.0','2.0.0-SNAPSHOT'],'1.0.0'],
  ['Two releases and two drafts',['1.0.0','1.1.0-SNAPSHOT','1.2.0','3.0.0-SNAPSHOT'],'1.2.0'],
  ['Only drafts',['1.0.0-SNAPSHOT','2.0.0-SNAPSHOT'],'2.0.0-SNAPSHOT'],
  ['Two releases',['1.2.0','1.10.0'],'1.10.0'],
  ['One release',['1.0.0'],'1.0.0'],
  ['No versions',[],null]
];
const row=(name,expected,actual)=>({name,expected,actual,pass:isDeepStrictEqual(expected,actual)});
export function checkJava(cwd){
  const cmd=name=>existsSync(join(javaRoot,name))?join(javaRoot,name):name;
  const calls=javaCases.map(([,versions])=>`try {System.out.println(Resolver.select(java.util.List.of(${versions.map(x=>JSON.stringify(x)).join(',')})));} catch(Exception e){System.out.println(e.getClass().getSimpleName());}`).join('\n');
  writeFileSync(join(cwd,'Hidden.java'),`class Hidden {public static void main(String[] args){${calls}}}`);
  const build=spawnSync(cmd('javac'),['-proc:none','-d','classes',domain,'Resolver.java','Hidden.java'],{cwd,encoding:'utf8'});
  if(build.status!==0)return {error:build.stderr.split('\n').slice(0,4).join('\n')};
  const lines=execFileSync(cmd('java'),['-cp','classes','Hidden'],{cwd,timeout:3000,encoding:'utf8'}).trim().split('\n');
  return {rows:javaCases.map(([name,,expected],j)=>row(name,expected,lines[j]==='null'?null:lines[j]))};
}
const base='/api/calm/namespaces/org.pay/conventions/c4-mapping/31/versions';
const extensions=[{id:'z',hubApi:1,commands:{show:{}}},{id:'a',hubApi:0}];
const personal={name:'users.ab',owned:true,exists:true};
const namespace='/api/calm/me/namespace';
const tests={
  Namespace:['createPersonalNamespace',[],namespace,[
    ['Created',201,personal,{name:'users.ab',created:true,location:'/elsewhere'}, {location:'/elsewhere'}],
    ['Exists',200,personal,{name:'users.ab',created:false,location:'/api/calm/namespaces/users.ab'}],
    ['Conflict',409,null,409]]],
  Extensions:['listExtensions',[],'/api/calm/extensions',[
    ['Order and fields',200,{values:extensions},extensions],['No extensions',200,{},[]],['Invalid envelope',200,'html',0],['Unauthorised',401,null,401]]],
  Conventions:['getConventionVersions',['org.pay','c4-mapping',31],base,[
    ['Order',200,{values:['1.2.0','1.10.0']},['1.2.0','1.10.0']],['Empty',200,{values:[]},[]],['Invalid envelope',200,'html',0],['Missing',404,null,404]]],
  'Control IDs':['listControls',['org'],'/calm/domains/org/controls',[
    ['Opaque and absent IDs',200,{values:[{name:'first',id:'007'},{name:'other'}]},[{name:'first',id:'007'},{name:'other'}]],['Forbidden',403,null,403]]]
};
export function checkType(text){
  const file=ts.createSourceFile('client.ts',text,ts.ScriptTarget.Latest,true);
  const summary=file.statements.find(n=>ts.isInterfaceDeclaration(n)&&n.name.text==='HubControlSummary');
  const id=summary?.members.find(n=>n.name?.getText()==='id');
  return row('Optional string id','string?',(id?.type?.getText()??'absent')+(id?.questionToken?'?':''));
}
export async function checkClient(cwd,t){
  const file=join(cwd,client);
  const js=buildSync({entryPoints:[file],platform:'node',format:'cjs',bundle:true,packages:'external',write:false,logLevel:'silent'}).outputFiles[0].text;
  const m={exports:{}};
  new Function('module','exports','require',js)(m,m.exports,createRequire(file));
  const [fn,args,path,cases]=tests[t.name],rows=[];
  const method=t.name==='Namespace'?'PUT':'GET';
  if(t.name==='Control IDs')rows.push(checkType(read(file)));
  for(const [name,status,data,expected,headers={}] of cases){
    const calls=[];
    const transport=async url=>{
      calls.push(url);
      if(status>=400)throw {isAxiosError:true,response:{status,data:'Unavailable'}};
      return {data:structuredClone(data),status,headers};
    };
    const c=new m.exports.CalmHubClient({}, {[method.toLowerCase()]:transport});
    let result;
    try{result=await c[fn](...args)}catch(e){result=e instanceof m.exports.HubClientError?e.status:e.name}
    rows.push(row(name,{calls:[path],result:expected},{calls,result}));
  }
  return {rows};
}
