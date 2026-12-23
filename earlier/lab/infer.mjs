import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {writeFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {trials,inputs} from './later.mjs';
import {weights,seeds,settings,question,chat} from './edits.mjs';
const dir=resolve('.amp/in/orb-backup/infer');
const {getLlama,LlamaCompletion}=await import(join(dir,'node_modules/node-llama-cpp/dist/index.js'));
const llama=await getLlama({gpu:false,build:'never'});
for(const size of ['0.6','1.7','4']){
  const modelPath=join(dir,size+'.gguf'),out=join(dir,size+'.json');
  assert(!existsSync(out));
  assert.equal(execFileSync('sha256sum',[modelPath],{encoding:'utf8'}).split(' ')[0],weights[size][1]);
  const model=await llama.loadModel({modelPath});
  const context=await model.createContext({contextSize:2048,threads:6});
  const rows=[];
  for(const t of trials)for(const arm of Object.keys(inputs)){
    const prompt=question(t,arm),tokens=model.tokenize(chat(prompt),true);
    assert(tokens.length+settings.maxTokens<2048);
    const sequence=context.getSequence();
    const completion=new LlamaCompletion({contextSequence:sequence});
    for(const seed of seeds){
      // generateCompletion resets to precisely the input tokens. A common prefix can be cached.
      const raw=await completion.generateCompletion(tokens,{...settings,seed});
      rows.push({size,task:t.name,arm,seed,raw});
    }
    completion.dispose();sequence.dispose();
    console.error(new Date().toISOString(),size,t.name,arm,rows.length);
  }
  writeFileSync(out,JSON.stringify(rows,null,2));
  await context.dispose();await model.dispose();
}
await llama.dispose();
