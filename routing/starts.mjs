import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sha} from './plan.mjs';
const lab=import.meta.dirname;
const versions={
 a:['e02','calm-plugins/vscode/src/extension/webview/canvas-panel.ts','if (!this.currentDocument || this.currentReadonly) return;\n        if (!this.syncCoordinator.canvasChanged())','if (!this.currentDocument) return;\n        if (!this.syncCoordinator.canvasChanged())'],
 b:['gates'],
 c:['e06','calm-hub/pom.xml','<file>${project.basedir.parent}/calm-diagram/src/lens/core.json</file>','<file>${project.basedir.parent}/calm-diagram/src/lens</file>'],
 d:['canvas'],
 e:['e09','calm-diagram/src/lens/LensCanvas.tsx','overlayFor?.(key).badges ?? []','overlayFor?.(key).badges'],
 f:['links'],
 clean:['e02']
};
for(const [id,[src,file,from,to]] of Object.entries(versions)){
 const original=fs.readFileSync(join(lab,'originals',src+'.patch'));
 let patch=original;
 if(file){
  const cwd=join(process.env.CANVAS_RUNS,'create-'+id);
  fs.cpSync(fs.realpathSync(join(process.env.CANVAS_RUNS,'base')),cwd,{recursive:true});
  const git=(...args)=>execFileSync('git',args,{cwd,input:original,maxBuffer:16e6});
  git('update-index','--refresh');
  git('apply','--index','--whitespace=nowarn','-');
  const path=join(cwd,file),text=fs.readFileSync(path,'utf8');
  assert.equal(text.split(from).length,2);fs.writeFileSync(path,text.replace(from,to));
  git('add',file);patch=git('diff','--cached','--full-index','--binary','HEAD');
  fs.rmSync(cwd,{recursive:true,force:true});
 }
 const out=join(lab,'start',id+'-extract');
 fs.writeFileSync(out+'.patch',patch,{flag:'wx'});
 fs.writeFileSync(out+'.json',JSON.stringify({id,src,original:sha(original),file,from,to,sha256:sha(patch)},null,2)+'\n',{flag:'wx'});
}
