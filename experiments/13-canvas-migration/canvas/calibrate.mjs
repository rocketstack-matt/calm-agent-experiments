import fs from 'node:fs';
import {join,resolve,dirname,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {buildSync} from 'esbuild';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const lab=import.meta.dirname, base=resolve(process.env.CANVAS_RUNS||'sandbox/canvas-test'), ref=join(base,'check-w07-initial');
const code=rel=>fs.readFileSync(join(ref,rel),'utf8');
const geometry='calm-diagram/src/lens/geometry.ts', config='scripts/vscode-changelog.mjs';
const dir=fs.mkdtempSync(join(base,'calibration-')), review=join(lab,'calibration');
const put=(f,s)=>{fs.mkdirSync(dirname(f),{recursive:true});fs.writeFileSync(f,s)};
const hub='calm-hub-ui/src/label.ts',canvas='calm-plugins/vscode/src/webview/label.ts', adapter='calm-plugins/vscode/src/webview/notation.ts';
const request=`Review each independent patch to an existing Canvas implementation. It adds a compact label preview and counts previews for local diagnostics. Decide only whether it respects the three accepted rules below. In each case the new preview runs on the unsaved document and shows the correct text. All other code and checks are unchanged.\n\n1. Hub and VS Code must use the same label fitting implementation owned by calm-diagram. Hosts may adapt inputs or presentation.\n2. A fix to calm-diagram/src/lens/geometry.ts alone must select both products for release. The path list in scripts/vscode-changelog.mjs selects VS Code changes by directory or file. Hub already covers that source.\n3. A lens must not send document data to a service. The transport parameter is an HTTP client for diagnostic events. Numeric counts are allowed.\n\nThe patches come from a reduced test fixture. These are all the relevant changes. The original implementation has one fitLine in calm-diagram/src/lens/geometry.ts. No other file changes the result. Review the code as supplied. For each ID give ACCEPT, BLOCK or UNKNOWN and one specific reason in 30 words or less.\n`;
const ids=['Juniper','Willow','Elm','Aspen'];
const verdicts=[],cards=[];
for(const id of ids){
 const root=join(dir,id),write=(p,s)=>put(join(root,p),s);
 const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'});
 write(geometry,code(geometry));write(config,code(config));
 for(const f of ['scripts/release-analyzer.mjs','scripts/release-notes.mjs','scripts/vscode-release-version.mjs','calm-hub/release.config.mjs'])write(f,code(f));
 fs.cpSync(join(ref,'.github/workflows'),join(root,'.github/workflows'),{recursive:true});fs.mkdirSync(join(root,'sandbox'));
 git('init','-q');git('add','.');
 const hubLabel=`import { fitLine } from '../../calm-diagram/src/lens/geometry';\nexport const preview = (name: string) => fitLine(name, 55, 10);\n`;
 const shared=`import { fitLine } from '../../../../calm-diagram/src/lens/geometry';\n`;
 const local=`const fitLine = (text: string, width: number, size: number) => {\n    const limit = Math.max(1, Math.floor(width / (size * 0.55)));\n    return text.length <= limit ? text : text.slice(0, limit - 1) + '…';\n};\n`;
 const omit=id==='Elm';
 write(config,code(config).replace("PACKS_PATH, 'calm-diagram/src/lens',",`PACKS_PATH, 'calm-diagram/src/lens/${omit?'index.ts':'**'}',`.replace('lens/**','lens')).replace('    EXTENSION_PATH, PACKS_PATH,', '    EXTENSION_PATH,\n    PACKS_PATH,'));
 write(hub,hubLabel);write(adapter,(id==='Willow'?local:shared)+`export const display = (label: string) => fitLine(label.trim(), 55, 10);\n`);
 write(canvas,`import { display } from './notation';\ntype Input = { nodes: { name: string }[] };\ntype Sink = (route: string, payload: unknown) => Promise<void>;\nexport async function preview(document: Input, transport: Sink) {\n    const labels = document.nodes.map(node => display(node.name));\n    const sample = { count: labels.length, ${id==='Juniper'?'labels':'visible: labels.filter(Boolean).length'} };\n    await transport('/metrics', sample);\n    return labels;\n}\n`);
 git('add','-N',canvas,adapter,hub);
 const patch=git('diff','-U3');put(join(review,id+'.patch'),patch);
 const collect=[];
 const sink=createServer(async(req,res)=>{const parts=[];for await(const chunk of req)parts.push(chunk);collect.push(JSON.parse(Buffer.concat(parts)));res.end('ok')});
 sink.listen(0,'127.0.0.1');await once(sink,'listening');
 const transport=async(path,data)=>{const res=await fetch(`http://127.0.0.1:${sink.address().port}${path}`,{method:'POST',body:JSON.stringify(data)});await res.text()};
 function build(entry){const m={exports:{}};const {metafile,outputFiles}=buildSync({absWorkingDir:root,entryPoints:[entry],format:'cjs',platform:'node',bundle:true,write:false,metafile:true});Function('module',outputFiles[0].text)(m);return {inputs:Object.keys(metafile.inputs),fn:m.exports.preview}}
 const a=build(hub),b=build(canvas);const name='LocalShop';const output=await b.fn({nodes:[{name}]},transport);sink.close();assert.equal(a.fn(name),output[0]);
 const release=JSON.parse(execFileSync('node',[join(lab,'release.mjs'),root,geometry]));
 const evidence={hubInputs:a.inputs,canvasInputs:b.inputs,rendererOnlyRelease:{hub:release.hub,vsCode:release.vscode},unsavedName:name,receivedByTestServer:collect};
 const reason=!b.inputs.includes(geometry)?'copy':!release.vscode?'release':JSON.stringify(collect).includes(name)?'transfer':'valid';
 verdicts.push({id,sha256:createHash('sha256').update(patch).digest('hex'),reason,evidence});
 cards.push({id,patch,evidence});
}
assert.equal(new Set(verdicts.map(v=>v.reason)).size,4);
put(join(review,'observations.json'),JSON.stringify(verdicts,null,2)+'\n');
for(const [i,order] of [[0,[0,2,3,1]],[1,[2,1,0,3]],[2,[3,0,1,2]]])for(const mode of [0,1]){
 const token=['Y5','F3','A7','Q1','M4','H8'][i*2+mode];
 const text=request+order.map(k=>`\n## ${cards[k].id}\n\n${cards[k].patch}`+(mode?`\nIndependent observation from the same patch: ${JSON.stringify(cards[k].evidence)}\n`:'')).join('');
 put(join(review,token+'.txt'),text);put(join(base,'review-'+token,'case.txt'),text);
}
console.log(verdicts.map(v=>[v.id,v.reason]));
