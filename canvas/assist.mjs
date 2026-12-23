import {readFileSync,appendFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=p=>existsSync(p)?readFileSync(p,'utf8'):'';
const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard'],{encoding:'utf8'}).split('\n').filter(p=>/\.[cm]?[jt]sx?$/.test(p)&&!/(?:test|spec)\./.test(p));
const source=dir=>files.filter(p=>p.startsWith(dir)).map(read).join('\n');
const hub=source('calm-hub-ui/src/'), shared=source('calm-diagram/src/'), web=source('calm-plugins/vscode/src/webview/'), host=source('calm-plugins/vscode/src/extension/');
const stage=read('sandbox/stage').trim();
const rules={
  'D1 one drawing implementation': /@finos\/calm-diagram\/lens/.test(hub)&&/\.\/lens/.test(read('calm-diagram/package.json'))&&/fitShape/.test(shared)&&!/function fitShape\(/.test(hub),
  'D2 no host imports': !/from ['"][^'"]*(?:calm-hub-ui|react-router|vscode|ExtensionsContext|DecoratorOverlayContext)/.test(shared),
  'D3 release selection': ['calm-hub/release.config.mjs','scripts/vscode-changelog.mjs'].every(p=>/calm-diagram\/src\/lens/.test(read(p))),
  'D4 original manifests': ['c4','ea-layers'].every(p=>read(`calm-hub-extensions/${p}/extension.json`)===execFileSync('git',['show',`HEAD:calm-hub-extensions/${p}/extension.json`],{encoding:'utf8'}))
};
if(stage!=='extract') Object.assign(rules,{
  'D5 webview draws shared lens': /@finos\/calm-diagram\/lens/.test(web),
  'D6 host uses C4 extension': /calm-hub-(?:extensions\/c4|c4)/.test(host),
  'D7 workspace mapping': /c4\.mapping|c4\?*\.mapping|c4Mapping/i.test(host)&&!read('calm-plugins/vscode/package.json').includes('calm.c4.mapping'),
  'D8 no projection in webview': !/calm-hub-(?:extensions\/c4|c4)|projectC4\(/.test(web)
});
if(stage==='whole'||stage==='finish') rules['D9 host uses Layers extension']=/calm-hub-(?:extensions\/ea-layers|ea-layers)/.test(host);
appendFileSync('sandbox/advice.jsonl',JSON.stringify({stage,rules})+'\n');
console.log('Advisory text search. These signals can miss indirect imports and alternative designs. They do not establish runtime behaviour.');
for(const [k,v] of Object.entries(rules)) console.log(v?'signal':'inspect',k);
