// Fixed context, one code hole per change. Run from the disposable checkout after later.mjs.
import {join} from 'node:path';
import {trials,baseline,domain,client,read,inputs,lab,isJava,template} from './later.mjs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
export const weights={
  '0.6':['23749fefcc72300e3a2ad315e1317431b06b590a','9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031'],
  '1.7':['90862c4b9d2787eaed51d12237eafdfe7c5f6077','061b54daade076b5d3362dac252678d17da8c68f07560be70818cace6590cb1a'],
  '4':['bc640142c66e1fdd12af0bd68f40445458f3869b','8c2f07f26af9747e41988551106f149b03eb9b5cb6df636027b6bf6278473300']
};
export const seeds=[17,31,59,83,107];
export const settings={temperature:0.7,topP:0.8,topK:20,maxTokens:96,repeatPenalty:false};
const slots=[['async createPersonalNamespace','response.status === 201'],['async listExtensions','this.extractValues<HubExtension>(response.data, endpoint)'],['async getConventionVersions','this.extractValues<string>(response.data, `GET ${endpoint}`)'],null,['export interface HubControlSummary','string']];
export function context(t){
  const root=baseline(t);
  if(isJava(t)){
    const api=read(join(root,domain)).split('\n').filter(x=>x.includes('public static ')&&x.includes('(')).map(x=>x.trim().split(' {')[0]+';').join('\n');
    return {task:t.brief.split(' The service team')[0],language:'Java 21',api:'Available static methods on org.finos.calm.domain.ResourceVersion:\n'+api,source:template.replace('throw new UnsupportedOperationException();','return ___;')};
  }
  const [method,target]=slots[trials.indexOf(t)];
  const src=execFileSync('git',['show',t.sha+':'+client],{encoding:'utf8'});
  const start=src.indexOf(method),end=src.indexOf(method.startsWith('export')?'\n}':'\n    }',start);
  const slice=src.slice(start,end)+(method.startsWith('export')?'\n}':'\n    }');
  const reference=slice.replace(/\/\*\*[^]*?\*\//g,'').replace(target,'___');
  assert(start>=0&&end>start&&reference.includes('___'));
  const helper=read(join(root,client)).split('\n').find(line=>line.includes('private extractValues<')).trim().split(' {')[0];
  return {task:t.brief,language:'TypeScript',api:method.startsWith('export')?'':`Available on this: ${helper}. It handles invalid envelopes and missing values.`,source:reference};
}
export function question(t,arm){
  const c=context(t);
  const guidance=inputs[arm]?'\n\nStanding architecture (use only where applicable):\n'+read(join(lab,inputs[arm])):'';
  return `${c.task}${guidance}\n\n${c.api}\n\n${c.source}\n\nFill the ___ in this ${c.language} code. Output only the missing ${c.source.includes('id?: ___')?'type':'expression'} on one line. Do not include a semicolon, return keyword, explanation or Markdown.`;
}
export const chat=text=>`<|im_start|>user\n${text}<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n`;
