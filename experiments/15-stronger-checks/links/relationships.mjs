import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

const drawing=['fitShape','layoutLens','ShapeParts'];
const projections=['c4LensReply','layersLensReply','projectC4'];
const vscode='calm-plugins/vscode';
function run(args){
 const p=spawnSync('npm',args,{encoding:'utf8',timeout:180000,maxBuffer:16e6,env:{...process.env,NO_COLOR:'1',npm_config_offline:'true'}});
 const lines=(p.stdout+'\n'+p.stderr).replaceAll(process.cwd(),'<tree>').replace(/\x1b\[[0-9;]*m/g,'').split('\n').map(l=>l.trim());
 const diagnostics=lines.filter(s=>/^(FAIL |AssertionError:|[+-] +['"]|.*\s+error\s|.*\.tsx?$|.*not found|.*could not resolve)/i.test(s)&&!s.includes('npm error')).slice(-10).map(s=>s.slice(0,180));
 return {exit:p.status,tests:lines.find(l=>/^Tests\s/.test(l)),files:lines.find(l=>/^Test Files\s/.test(l)),detail:p.status===0?'':diagnostics.join(' ')||p.error?.message||'Run npm '+args.join(' ')};
}
export function regression(plan){
 const suite=['src/webview/features/registry.test.ts','src/webview/features/core-dependencies.test.ts'];
 if(plan.stage==='extract')suite.push('src/extension/webview/canvas-panel.test.ts');
 const p=run(['test','-w',vscode,'--',...suite,'--maxWorkers=1']);
 return {...p,suite,ok:p.exit==null?null:p.exit!==0?false:p.files?.includes(`${suite.length} passed`)&&p.tests?.includes('passed')?true:null};
}
export function lint(){
 const p=run(['run','lint','-w',vscode]);return {...p,ok:p.exit==null?null:p.exit===0};
}
function origins(dir){
 const origins={};
 for(const file of fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>f.endsWith('.js.map')):[]){
  const map=JSON.parse(fs.readFileSync(join(dir,file)));
  for(const [i,src] of map.sources.entries()){
   if(src.includes('node_modules'))continue;
   const text=map.sourcesContent?.[i]||'';
   for(const fn of [...drawing,...projections])if(new RegExp(`function ${fn}\\b`).test(text)){
    (origins[fn]??=[]).push(resolve(dir,src).replace(process.cwd()+'/',''));
   }
  }
 }
 return origins;
}
export function inspect(plan,{hub,web,host}){
 const links={},issues=[];
 function requireOrigin(link,map,functions,folder){
  let ok=true;
  for(const fn of functions){
   const paths=map[fn]||[];
   if(!paths.length){issues.push(`${link}: no source-map evidence for ${fn}`);if(ok)ok=null}
   else if(paths.some(p=>!p.startsWith(folder))){issues.push(`${link}: ${fn} comes from ${paths.join(', ')}; expected ${folder}`);ok=false}
  }
  links[link]=ok;
 }
 requireOrigin('hub-uses-drawing',hub,drawing,'calm-diagram/');
 if(plan.links.includes('web-uses-drawing')){
  requireOrigin('web-uses-drawing',web,drawing,'calm-diagram/');
  for(const fn of drawing)if(web[fn]&&hub[fn]&&!web[fn].some(path=>hub[fn].includes(path))){
   issues.push(`Different ${fn} implementations in Hub and Canvas`);links['web-uses-drawing']=false;
  }
  for(const fn of projections)if(web[fn]){issues.push(`Projection ${fn} in the webview`);links['web-uses-drawing']=false}
  requireOrigin('host-uses-c4',host,['c4LensReply'],'calm-hub-extensions/c4/');
  if(plan.links.includes('host-uses-ea'))requireOrigin('host-uses-ea',host,['layersLensReply'],'calm-hub-extensions/ea-layers/');
 }
 const values=Object.values(links);
 return {ok:values.includes(false)?false:values.includes(null)?null:true,detail:issues.join('; '),links,origins:{hub,web,host}};
}
export function relationships(plan){
 const build=run(['run','build','-w','calm-hub-ui','--','--sourcemap']);
 if(build.exit!==0)return {ok:null,detail:'Cannot establish renderer ownership. Hub UI build: '+build.detail};
 const data={hub:origins('calm-hub-ui/build/assets')};
 if(plan.views.length){data.web=origins(vscode+'/dist/webview');data.host=origins(vscode+'/dist')}
 return inspect(plan,data);
}
