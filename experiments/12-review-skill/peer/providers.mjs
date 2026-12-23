// Run next to a built CALM CLI in a disposable preview. No provider is contacted.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
const read = f=>readFileSync(f,'utf8');
const skill=read(join(import.meta.dirname,'reviewing-calm/SKILL.md'));
const body=skill.split('---\n').at(-1).trim();
assert.match(skill,/^---\nname: reviewing-calm\ndescription: Reviews /);
const directory=mkdtempSync('sandbox/skill-preview-');
const locations={
  copilot:'.github/agents/reviewing-calm.agent.md',
  kiro:'.kiro/steering/reviewing-calm.md',
  claude:'.claude/skills/reviewing-calm/SKILL.md',
  codex:'.agents/skills/reviewing-calm/SKILL.md',
  bob:'.bob/skills/reviewing-calm/SKILL.md',
  opencode:'.opencode/skills/reviewing-calm/SKILL.md'
};
assert.deepEqual(readdirSync('cli/dist/calm-ai/ai-assistants').sort(),Object.keys(locations).map(p=>p+'.json').sort());
console.log('Fresh disposable preview:',directory);
for(const [provider,file] of Object.entries(locations)){
  const target=join(directory,provider);
  mkdirSync(target);
  execFileSync(process.execPath,['cli/dist/index.js','init-ai','-p',provider,'-d',target],{stdio:'pipe'});
  const config=JSON.parse(read('cli/dist/calm-ai/ai-assistants/'+provider+'.json'));
  const primary=join(target,config.topLevelDirectory,config.topLevelPromptFileName);
  const old=read(primary);
  assert(config.skillPrompts.every(name=>old.includes(name)));
  const review=join(target,file);
  mkdirSync(dirname(review),{recursive:true});
  const prompt=provider==='copilot'?`---\ndescription: Reviews a change against CALM or checks code for architectural drift.\ntools: ['search/codebase', 'execute/runInTerminal']\n---\n\n${body}\n`:
    provider==='kiro'?`---\ninclusion: manual\n---\n\n${body}\n`:skill;
  writeFileSync(review,prompt,{flag:'wx'});
  assert.equal(read(primary),old);
  assert.equal(read(review).split('---\n').at(-1).trim(),body);
  assert(!config.skillPrompts.some(name=>prompt.includes(name)));
  console.log(provider,config.skillPrompts.length,'guides remain separate from',file);
}
