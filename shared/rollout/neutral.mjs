import {coding,queue,req} from './coding.mjs';
import assert from 'node:assert/strict';
// Follow-up after seeing incomplete switches. The only difference is the output template.
export function neutral(){
  return coding().filter(row=>row.id.includes('-activate-')).map(({id,request})=>{
    const prompt=request.prompt.replace('{"edit":{"list":"replacement body"}}','an object containing an "edit" object');
    assert.notEqual(prompt,request.prompt);
    return {id:'neutral'+id.slice(1),request:{...request,prompt}};
  });
}
if(process.argv.includes('--neutral'))queue(3,neutral());
