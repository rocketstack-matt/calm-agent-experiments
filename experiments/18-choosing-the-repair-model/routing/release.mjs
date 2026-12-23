import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {parse} from 'yaml';
import {minimatch} from 'minimatch';
const root=resolve(process.argv[2]);
const {default:config}=await import(join(root,'calm-hub/release.config.mjs'));
const {analyzeCommits}=await import(join(root,'scripts/release-analyzer.mjs'));
const {planRelease}=await import(join(root,'scripts/vscode-release-version.mjs'));
const dir=mkdtempSync(join(root,'sandbox/release-'));
const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8'}).trim();
const write=(path,text)=>{mkdirSync(dirname(join(dir,path)),{recursive:true});writeFileSync(join(dir,path),text)};
const commit=title=>{git('add','-A');git('-c','commit.gpgsign=false','-c','core.hooksPath=/dev/null','commit','-qm',title)};
const path=process.argv[3]||'calm-diagram/src/lens/geometry.ts';
const message=`fix(${path.split('/')[0]}): keep a label intact`;
const prior=process.cwd();
try{
 git('init','-q','-b','main');write('calm-plugins/vscode/package.json','{"version":"0.9.10"}');write(path,'before');commit('chore: fixture');git('tag','vscode-v0.9.10');write(path,'after');commit(message);
 process.chdir(dir);
 const hub=await analyzeCommits(config.plugins[0][1],{cwd:dir,commits:[{hash:git('rev-parse','HEAD'),message}],logger:{log(){}}});
 const vscode=planRelease(dir);
 const paths={};
 for(const name of ['build-calm-hub','build-calm-hub-ui','build-vscode-extension','docker-publish-calm-hub','docker-publish-calm-hub-native','docker-publish-calm-hub-readonly','docker-publish-calm-hub-readonly-native']){
  const yaml=parse(readFileSync(join(root,`.github/workflows/${name}.yml`),'utf8'));
  const patterns=yaml.on[name.startsWith('build-')?'pull_request':'push']?.paths;
  paths[name]=patterns?patterns.reduce((selected,rule)=>minimatch(path,rule.replace(/^!/,''),{dot:true})?!rule.startsWith('!'):selected,false):null;
 }
 console.log(JSON.stringify({path,hub:hub||null,vscode:vscode.next||null,paths}));
}finally{process.chdir(prior);rmSync(dir,{recursive:true,force:true})}
