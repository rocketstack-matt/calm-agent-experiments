import fs from 'node:fs';
import {resolve} from 'node:path';
import ts from 'typescript';

// A package script can miss files or compile them with different options.
export function destination(){
 const root=resolve('calm-diagram');
 const flags=['strict','noUncheckedIndexedAccess','exactOptionalPropertyTypes'];
 const file=resolve(root,'tsconfig.json');
 const config=ts.getParsedCommandLineOfConfigFile(file,{}, {...ts.sys,onUnRecoverableConfigFileDiagnostic(d){throw Error(String(d.messageText))}});
 const lens=ts.sys.readDirectory(root+'/src/lens',['.ts','.tsx']);
 const files=[...new Set([...config.fileNames,...lens])];
 const program=ts.createProgram(files,{...config.options,noEmit:true,noCheck:false,...Object.fromEntries(flags.map(k=>[k,true]))});
 const errors=[...config.errors,...ts.getPreEmitDiagnostics(program)].filter(d=>d.category===ts.DiagnosticCategory.Error);
 const issues=flags.filter(k=>config.options[k]!==true).map(k=>'Enable '+k+' on the library');
 if(!lens.length)issues.push('No TypeScript code in calm-diagram/src/lens');
 for(const f of lens)if(/@ts-(?:nocheck|ignore)/.test(fs.readFileSync(f,'utf8')))issues.push('Suppression in '+f.slice(root.length+1));
 const diagnostics=errors.map(d=>(d.file?d.file.fileName.replace(process.cwd()+'/','')+':'+(d.file.getLineAndCharacterOfPosition(d.start||0).line+1)+' ':'')+'TS'+d.code+' '+ts.flattenDiagnosticMessageText(d.messageText,' ').slice(0,160));
 const ok=issues.length+errors.length===0;
 return {ok,lensFiles:lens.length,errors:errors.length,issues,detail:ok?'':[...issues,`${errors.length} errors with ${flags.join(', ')}`,...diagnostics.slice(0,3)].join('; '),diagnostics};
}
