import fs from 'node:fs';
import {join,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=process.cwd();
const dir=fs.mkdtempSync(join(root,'sandbox/lock-'));
try {
 const workspaces=JSON.parse(fs.readFileSync('package.json')).workspaces;
 for(const p of ['package-lock.json','package.json','.npmrc',...workspaces.map(w=>`${w}/package.json`)]){
  fs.mkdirSync(join(dir,dirname(p)),{recursive:true});fs.copyFileSync(p,join(dir,p));
 }
 execFileSync('npm',['install','--package-lock-only','--ignore-scripts','--offline','--no-audit','--no-fund'],{cwd:dir,stdio:'inherit'});
 fs.copyFileSync(join(dir,'package-lock.json'),'package-lock.json');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
