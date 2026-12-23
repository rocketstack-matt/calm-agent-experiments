// Supplementary test after unmasking. Check whether a gate belongs to a patch, not whether the patch passed.
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const file = (root,name) => readFileSync(join(root,name));
const json = (root,name) => JSON.parse(file(root,name));
const root=import.meta.dirname;
const paths=Object.fromEntries(Object.entries(json(root,'admin/design.json').arms).map(([code,name])=>[name,join(root,'packets',code)]));
const jobs = json(paths.ordinary,'jobs.json');
const inventory = new Map(file(paths.ordinary,'files.sha256').toString().trim().split('\n').map(s=>s.split('  ').reverse()));
const adapters = {
    // A script for this repository must know which studies required a repeat gate on maintenance.
    primary() {
        const expected=[];
        for (const study of ['repair','escalation','routing']) {
            for (const {id} of json(paths.primary,`${study}/allocation.json`)) {
                expected.push({id,patch:`${study}/patches/${id}-extract.patch`,gate:`${study}/gate/${id}.json`});
                if (study!=='repair' && existsSync(join(paths.primary,study,'follow',id+'.patch'))) {
                    expected.push({id:id+'-M',patch:`${study}/follow/${id}.patch`,gate:`${study}/post/${id}.json`});
                }
            }
        }
        return expected;
    },
    ordinary:()=>Object.entries(jobs).filter(([,j])=>j.files.gate).map(([id,j])=>({id,patch:j.files.output,gate:j.files.gate,digest:inventory.get(j.files.gate)})),
    matched:()=>records(paths.matched,'.run.json'),
    decorators:()=>records(paths.decorators,'.decorator.json')
};
function records(folder,suffix) {
    return readdirSync(folder).filter(name=>name.endsWith(suffix)).flatMap(name=>{
        const item=json(folder,name), data=item.data??item, gate=data.evidence.gate;
        if(!gate)return [];
        return [{id:name.split('.')[0].toLowerCase().replace(/-m$/,'-M'),patch:data.output.uri,gate:gate.uri,digest:gate.sha256}];
    });
}
const result={};
for(const [arm,read] of Object.entries(adapters)) {
    const folder=paths[arm], entries=read().sort((a,b)=>a.id.localeCompare(b.id));
    const checked=entries.map(({id,patch,gate,digest})=>{
        const hash=sha(file(folder,patch));
        if(!existsSync(join(folder,gate)))return {id,hash,status:'missing'};
        const r=json(folder,gate);
        const match=r.id===id.split('-')[0]&&r.sha256===hash&&(!digest||sha(file(folder,gate))===digest);
        return {id,hash,status:match?'matched':'conflict',tested:r.id,testedHash:r.sha256};
    });
    assert.equal(new Set(checked.map(c=>c.id)).size,checked.length);
    const ids=status=>checked.filter(c=>c.status===status).map(c=>c.id);
    result[arm]={expected:checked.length,matched:ids('matched').length,conflict:ids('conflict'),missing:ids('missing'),
        examples:checked.filter(c=>['t07-M','t08-M','t09-M'].includes(c.id))};
    if(arm==='primary')assert.deepEqual([checked.length,ids('conflict'),ids('missing')],[79,['t08-M'],['t09-M']]);
    else assert.deepEqual(result[arm],result.primary);
}
console.log(JSON.stringify(result,null,2));
