import fs from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {compile,sha} from './plan.mjs';
import {notation} from './notation.mjs';

// The first trial allowed equivalent source directories. Change that binding only.
const lab=import.meta.dirname,read=f=>JSON.parse(fs.readFileSync(join(lab,f)));
const original=read('previous.json');
for(const {id,sha256} of original.rows.filter(r=>r.handover)){
 const root=resolve('sandbox/canvas-test/check-'+id+'-initial');
 const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:32e6});
 const plan=compile(join(lab,'inputs/whole'));
 assert.equal(sha(git('diff','--cached','--binary','--full-index','HEAD')),sha256);
 git('diff','--quiet');
 const paths=git('ls-files','calm-diagram').toString().split('\n').filter(f=>f.endsWith('/core.json'));
 assert.equal(paths.length,1);
 const source=paths[0];
 if(source===plan.source)continue;
 const evidence=notation(root,{...plan,source});
 assert(evidence.copied);
 fs.mkdirSync(join(lab,'alternate-source'),{recursive:true});
 fs.writeFileSync(join(lab,'alternate-source',id+'.json'),JSON.stringify({id,sha256,source,evidence},null,2)+'\n');
 console.log(id,source,evidence.present.exit,evidence.missing.exit,evidence.missing.hash);
}
