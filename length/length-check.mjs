// Supplementary observation after the assignment. Run in a trusted copy with Node 26.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {stripTypeScriptTypes} from 'node:module';

const read = name => readFileSync(new URL(name,import.meta.url));
const sha = b => createHash('sha256').update(b).digest('hex');
const events = read('events.jsonl').toString().trim().split('\n').map(line=>JSON.parse(line));
const record = JSON.parse(read('canvas-live.decorator.json')).data;
assert.equal(sha(read('events.jsonl')),record.events.sha256);
assert.equal(sha(read('snapshot.json')),'e14558f92ea765b293955384ac7252b3d32bdb1f0df818297d5e7ea7af93015f');
assert.equal(JSON.parse(read('snapshot.json')).events.sha256,record.events.sha256);
const results=[];
for(const [version,event] of [['before',events[0]],['after',events.at(-1)]]) {
    const file=read(version+'.ts');
    assert.equal(sha(file),event.files['calm-diagram/src/lens/geometry.ts']);
    const code=stripTypeScriptTypes(file.toString());
    const {wrap}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
    for(const length of [256,512,1024,2048]) {
        const word='a'.repeat(length), iter=String.prototype[Symbol.iterator];
        let visits=0,lines;
        try {
            // Count only characters yielded by string iteration, not the cost of slicing or joining.
            String.prototype[Symbol.iterator]=function*(){
                const cursor=iter.call(this);
                for(let item=cursor.next();!item.done;item=cursor.next()) {visits++;yield item.value;}
            };
            lines=wrap(word,44,10);
        } finally {String.prototype[Symbol.iterator]=iter;}
        assert.deepEqual(lines,Array(length/8).fill('aaaaaaaa'));
        assert.deepEqual(lines,wrap(word,44,10));
        results.push({version,length,lines:lines.length,visits});
    }
}
console.log(JSON.stringify({snapshot:record.snapshot,rows:results},null,2));
