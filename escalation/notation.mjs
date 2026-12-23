import fs from 'node:fs';
import {join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {sha} from './plan.mjs';

const original='c40d3b6358db3791e578f91f8c5503fabe24b39bb2542f6e2d6236e19f6f6237';
export const hashFile=p=>fs.existsSync(p)?sha(fs.readFileSync(p)):null;
export function notation(root,plan){
 const {source,classpath,profile}=plan;
 const temp=fs.mkdtempSync(join(root,'sandbox/notation-'));
 try{
  fs.mkdirSync(join(temp,'.mvn'));
  for(const path of ['.nvmrc','package.json','pom.xml','calm-hub/pom.xml','calm-hub/src','calm-hub/mongo/standards',source]){
   if(!fs.existsSync(join(root,path)))continue;
   fs.mkdirSync(dirname(join(temp,path)),{recursive:true});fs.cpSync(join(root,path),join(temp,path),{recursive:true});
  }
  const out=join(temp,'calm-hub/target/classes',classpath),src=join(temp,source);
  const sourceHash=hashFile(src),duplicate=fs.existsSync(join(temp,'calm-hub/src/main/resources',classpath));
  const args=['-o','-B','-f','calm-hub/pom.xml','-P'+profile,'process-resources'];
  function run(){
   const env={...process.env,JAVA_HOME:fs.realpathSync(join(root,'sandbox/jdk')),MAVEN_OPTS:'-Xmx640m -XX:ActiveProcessorCount=2'};
   const p=spawnSync(join(root,'mvnw'),args,{cwd:temp,encoding:'utf8',timeout:120000,env});
   const lines=(p.stdout+'\n'+p.stderr).replaceAll(temp,'<test>').replaceAll(root,'<checkout>').split('\n');
   const error=lines.filter(s=>/^\[ERROR\]|core\.json|notation|JAVA_HOME/i.test(s)).slice(0,10).map(s=>s.slice(0,300));
   return {exit:p.status,hash:hashFile(out),error};
  }
  const present=run();
  const changed=fs.existsSync(src)?Buffer.concat([fs.readFileSync(src),Buffer.from('\n  \n')]):null;
  fs.rmSync(join(temp,'calm-hub/target'),{recursive:true,force:true});
  if(changed)fs.writeFileSync(src,changed);
  const refreshed=run(),changedHash=changed&&sha(changed);
  const propagated=!!changed&&refreshed.exit===0&&refreshed.hash===changedHash&&changedHash!==sourceHash;
  fs.rmSync(join(temp,'calm-hub/target'),{recursive:true,force:true});fs.rmSync(src,{force:true});
  const missing=run();
  const copied=sourceHash===original&&!duplicate&&present.exit===0&&present.hash===sourceHash;
  const rejected=missing.exit===1&&missing.error.some(e=>/core\.json/i.test(e));
  const ok=copied&&rejected&&propagated;
  const detail=[!copied&&`expected one ${source} copied unchanged to ${classpath}`,!rejected&&`missing core.json: expected Maven to stop with a diagnostic, exit was ${missing.exit}`,!ok&&[...present.error,...missing.error].filter(x=>/ERROR/.test(x)).slice(0,3).join(' ')].filter(Boolean).join('; ');
  return {ok,detail:detail+(propagated?'':' changed bytes did not reach Maven'),args,sourceHash,original,duplicate,present,missing,copied,rejected,changedHash,refreshed,propagated};
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
