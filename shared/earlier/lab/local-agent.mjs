// A constrained local coding agent: read one domain file, implement select, add an assertion.
import {join,resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {trials,inputs,isJava,lab,read,baseline,domain,brief,template,smoke} from './later.mjs';
import {weights,settings,chat} from './edits.mjs';
const t=trials.find(isJava),dir=resolve('.amp/in/orb-backup/infer');
export const browse=['ResourceMapping','ResourceType','ResourceVersion'];
export const seeds=[17,31];
export function start(arm){
  const standing=inputs[arm]?`\nStanding architecture:\n${read(join(lab,inputs[arm]))}`:'';
  return `BRIEF.md\n${brief(t)}${standing}\nResolver.java\n${template}\nSmoke.java\n${smoke}\nYou have one source lookup before editing. Which existing Hub domain file do you want to inspect? Choose A, B or C.\n${browse.map((f,i)=>'ABC'[i]+': '+f+'.java').join('\n')}\nReply with one letter.`;
}
export function lookup(letter){
  const file=browse['ABC'.indexOf(letter)]+'.java';
  return `${file}\n${read(join(baseline(t),dirname(domain),file))}`;
}
export const implementation='Supply only the Java statements replacing the throw in Resolver.select. The tool inserts them inside the existing method. Do not repeat the method signature. End your answer after the code block.';
export const test='Supply one additional Java assert statement to append inside Smoke.main. The runner will run bash check.sh on your edits. End your answer after the code block.';
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {getLlama,LlamaCompletion}=await import(join(dir,'node_modules/node-llama-cpp/dist/index.js'));
  const llama=await getLlama({gpu:false,build:'never'});
  const grammar=await llama.createGrammar({grammar:'root ::= [ABC]'});
  for(const size of ['0.6','1.7','4']){
    const modelPath=join(dir,size+'.gguf'),out=join(dir,'agent-'+size+'.json');
    assert(!existsSync(out));
    assert.equal(execFileSync('sha256sum',[modelPath],{encoding:'utf8'}).split(' ')[0],weights[size][1]);
    const model=await llama.loadModel({modelPath});
    const ctx=await model.createContext({contextSize:4096,threads:6});
    const runs=[];
    for(const arm of Object.keys(inputs))for(const seed of seeds){
      const seq=ctx.getSequence(),completion=new LlamaCompletion({contextSequence:seq});
      let log='';
      async function turn(text,prefix,opts){
        log+=chat(text)+prefix;
        const tokens=model.tokenize(log,true);
        assert(tokens.length+opts.maxTokens<3600);
        const result=await completion.generateCompletion(tokens,{...settings,seed,...opts});
        log+=result+(prefix?'\n```':'')+'<|im_end|>\n';
        return result;
      }
      const letter=await turn(start(arm),'',{grammar,maxTokens:1});
      assert.match(letter,/^[ABC]$/);
      const opts={maxTokens:160,customStopTriggers:['```']};
      const body=await turn(lookup(letter)+'\n'+implementation,'```java\n',opts);
      const assertion=await turn(test,'```java\n',{...opts,maxTokens:90});
      runs.push({size,arm,seed,letter,body,assertion});
      console.log(size,arm,seed,letter);
      completion.dispose();seq.dispose();
    }
    writeFileSync(out,JSON.stringify(runs,null,2));
    await ctx.dispose();await model.dispose();
  }
  await llama.dispose();
}
