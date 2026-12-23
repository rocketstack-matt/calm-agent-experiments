import fs from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {compile,sha} from './plan.mjs';
import {provider,exercise} from './endpoints.mjs';
import {notation} from './notation.mjs';
const here=import.meta.dirname,root=process.env.CANVAS_RUNS;
const cwd=join(root,'mutations'),start=join(here,'start/r03-extract.patch');
if(!fs.existsSync(cwd)){
 execFileSync('bash',[join(here,'seed.sh'),'mutations']);
 execFileSync('git',['apply','--index','--whitespace=nowarn',start],{cwd});
 fs.symlinkSync(process.env.JAVA_HOME,join(cwd,'sandbox/jdk'));
}
process.chdir(cwd);
const plan=compile(join(here,'inputs'));
const build=()=>execFileSync('npm',['run','build','-w','calm-diagram'],{stdio:'pipe'});
const results={};
const bridge=()=>exercise('calm-plugins/vscode','bridge.ts');
const panel=()=>exercise('calm-hub-ui','panel.tsx');
const resource=()=>notation(cwd,plan);
function change(name,file,from,to,probe){
 const text=fs.readFileSync(file,'utf8'),changed=text.replace(from,to);assert.notEqual(text,changed);
 try{
  fs.writeFileSync(file,changed);if(name==='drawing')build();
  const result=probe();console.log(name,result.ok,result.detail.slice(0,100));assert.equal(result.ok,false);
  results[name]={file,from,to,result};
 }finally{fs.writeFileSync(file,text);if(name==='drawing')build()}
}
build();
change('web','calm-plugins/vscode/src/webview/stores/sync-bridge.ts',"type: 'canvasChanged', json","type: 'canvasChanged', json: '{}'",bridge);
change('host','calm-plugins/vscode/src/extension/webview/canvas-panel.ts',"type: 'modelUpdated',\n            json: this.currentDocument.getText()","type: 'modelUpdated',\n            json: '{}'",bridge);
change('drawing','calm-diagram/src/lens/index.ts',"export * from './reply.js';",'',provider);
change('hub','calm-hub-ui/src/extensions/lens/DiagramLensView.tsx','panel.blocks.map','panel.blocks.slice(0,0).map',panel);
change('notation',plan.source,'{','{ ',resource);
change('backend','calm-hub/pom.xml','<include>core.json</include>','<include>missing.json</include>',resource);
execFileSync('git',['diff','--quiet']);
assert.equal(sha(execFileSync('git',['diff','--binary','--full-index','--cached','HEAD'])),sha(fs.readFileSync(start)));
fs.writeFileSync(join(here,'controls/mutations.json'),JSON.stringify(results,null,2)+'\n',{flag:'wx'});
