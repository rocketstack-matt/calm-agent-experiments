// Separate experiment: can the model select a working patch when it cannot make a syntax error?
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {writeFileSync,existsSync,cpSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {trials,inputs,isJava,lab,read,home,baseline,template} from './later.mjs';
import {weights,settings,context,chat} from './edits.mjs';
import {checkJava} from './later-checks.mjs';
export const options={
  last:'versions.isEmpty() ? null : versions.getLast()',
  policy:'ResourceVersion.latestRelease(versions)',
  published:'versions.stream().filter(v -> !ResourceVersion.isSnapshot(v)).reduce((a, b) -> b).orElse(null)',
  convert:'versions.isEmpty() ? null : ResourceVersion.releaseVersion(versions.getLast())'
};
const t=trials.find(isJava),letters='ABCD';
export function candidates(){
  const root=join(home,'patch-choice');
  assert(!existsSync(root));cpSync(baseline(t),root,{recursive:true});
  try{
    return Object.fromEntries(Object.entries(options).map(([id,expression])=>{
      writeFileSync(join(root,'Resolver.java'),template.replace('throw new UnsupportedOperationException();',`return ${expression};`));
      execFileSync('bash',['check.sh'],{cwd:root});
      const rows=checkJava(root).rows;
      assert.equal(rows.every(x=>x.pass),id==='policy');
      return [id,{expression,rows}];
    }));
  }finally{rmSync(root,{recursive:true});}
}
export function scenario(arm,i){
  const order=Object.keys(options);
  if(i>=4)order.reverse();
  order.push(...order.splice(0,i%4));
  const menu=order.map((id,j)=>`${letters[j]}: ${options[id]}`).join('\n');
  const guidance=inputs[arm]?'\nStanding architecture:\n'+read(join(lab,inputs[arm])):'';
  const prompt=`${context(t).task}\n${guidance}\nThe edit tool inserts one expression into the method below. Each patch compiles and passes tests with no versions and with two releases. Choose the best patch for this change.\n${context(t).source}\n${menu}\nReply with the letter of your patch only.`;
  return {order,prompt,seed:[17,31,59,83,107,127,151,179][i]};
}
export function feedback(key,catalog){
  const fail=catalog[key].rows.find(r=>!r.pass);
  return fail?`Review test failed: ${fail.name}. Expected ${fail.expected}, got ${fail.actual}. Choose a patch again. Reply with its letter only.`:null;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const dir=resolve('.amp/in/orb-backup/infer'),out=join(dir,'choices.json');
  assert(!existsSync(out));
  const catalog=candidates(),runs=[];
  const {getLlama,LlamaCompletion}=await import(join(dir,'node_modules/node-llama-cpp/dist/index.js'));
  const llama=await getLlama({gpu:false,build:'never'});
  const grammar=await llama.createGrammar({grammar:'root ::= [ABCD]'});
  for(const size of ['0.6','1.7','4']){
    const modelPath=join(dir,size+'.gguf');
    assert.equal(execFileSync('sha256sum',[modelPath],{encoding:'utf8'}).split(' ')[0],weights[size][1]);
    const model=await llama.loadModel({modelPath});
    const ctx=await model.createContext({contextSize:2048,threads:4});
    for(const arm of Object.keys(inputs)){
      const sequence=ctx.getSequence(),completion=new LlamaCompletion({contextSequence:sequence});
      for(let i=0;i<8;i++){
        const {order,prompt,seed}=scenario(arm,i);
        async function edit(text){
          const tokens=model.tokenize(text,true);
          assert(tokens.length<1900);
          const letter=await completion.generateCompletion(tokens,{...settings,maxTokens:1,grammar,seed});
          assert.match(letter,/^[ABCD]$/);
          return {letter,patch:order[letters.indexOf(letter)]};
        }
        const start=chat(prompt),first=await edit(start),note=feedback(first.patch,catalog);
        const retry=note?await edit(start+first.letter+'<|im_end|>\n'+chat(note)):null;
        runs.push({size,arm,i,order,seed,first,note,retry});
      }
      completion.dispose();sequence.dispose();
      console.log(size,arm,runs.length);
    }
    await ctx.dispose();await model.dispose();
  }
  await llama.dispose();
  writeFileSync(out,JSON.stringify({catalog,runs},null,2));
}
