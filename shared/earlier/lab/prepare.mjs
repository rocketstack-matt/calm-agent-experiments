// Run from the root of a FINOS architecture-as-code clone with the historic objects.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
export const output=resolve('.amp/in/orb-backup/trials');
export const cases={
  hub:{change:'df32ab86f24df1be9cfdbdf4d1d67a02970866f8',model:'latest',runs:{jade:'plain',amber:'calm',iris:'prose',oak:'prose',mint:'plain',indigo:'calm'}},
  flow:{change:'4adfd43e048dfd412ff2b0591611abcdeef17ced',model:'identity',runs:{ash:'calm',ivy:'plain',elm:'prose',birch:'plain',lime:'calm',reed:'prose'}}
};
function prose(m){
  const [a,b]=m.nodes, [r]=m.relationships, [c]=Object.values(r.controls), [{config:k}]=c.requirements;
  return `# ${k['control-id']}: ${k.name}\n\n${a.name} (${a.metadata.source}): ${a.description}\n\n${b.name} (${b.metadata.source}): ${b.description}\n\n${a.name} → ${b.name}: ${r.description}\n\n${c.description} ${k.description}\n\nReference: ${k.reference}\n\nCheck: ${k.check}\n`;
}
export function unpack(ref,path,include=[]){
  if(existsSync(path))throw new Error(`Choose a clean working directory: ${path}`);
  mkdirSync(path,{recursive:true});
  const archive=execFileSync('git',['archive',ref,...include],{maxBuffer:150e6});
  execFileSync('tar',['xf','-','-C',path],{input:archive});
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  for(const [task,{change,model,runs}] of Object.entries(cases)){
    const root=resolve(output,task),src=resolve(here,model+'.architecture.json');
    unpack(change+'^',root+'/base');
    unpack(change,root+'/merged');
    const text=prose(JSON.parse(readFileSync(src)));
    writeFileSync(`${here}/${model}.md`,text);
    for(const [id,arm] of Object.entries(runs)){
      const dest=resolve(root,id);
      execFileSync('cp',['-a',root+'/base',dest]);
      copyFileSync(`${here}/${task}.md`,dest+'/BRIEF.md');
      if(arm==='prose')writeFileSync(dest+'/DIRECTION.md',text);
      if(arm==='calm')copyFileSync(src,dest+'/DIRECTION.architecture.json');
    }
  }
  for(const [id,suffix] of [['base','^'],['merged','']])unpack('d66b448f73241dde9729a3b8b055e4c4968f3105'+suffix,`${output}/june/${id}`,['calm-hub-ui/src','calm-models/src/diff']);
}
