import {mkdirSync,writeFileSync,readFileSync,copyFileSync,existsSync} from 'node:fs';
import {paths,here,filename,read,save} from './study.mjs';
import assert from 'node:assert/strict';
const root='.amp/in/orb-backup/incoming/';
const allocation=[];
for(const [i,p] of paths.entries()){
  const tag='r'+(10+(i*7)%12),dir=root+tag+'/';
  const reader=(p.lane+1)%3;
  allocation.push({tag,...p,reader});
  const src=p.arm==='calm'?`Use the published architecture from the disposable Hub at http://127.0.0.1:14871, namespace transfer-study, mapping hub-${p.id}. The current release is 1.5.0. Use the local CLI via node cli/dist/index.js hub, or read-only Hub calls. Do not access other mappings.`:`The published design is the set of Markdown files in ${dir}design/. Read it with standard tools. Numbered notes are in chronological order, with later decisions superseding earlier ones.`;
  const brief=`Another team has handed you a CALM Hub discovery design. Build a small Java 21 adapter for a new client. Use the published design as your authority, even if the real product differs. ${src}

Implement Bridge.java without changing signatures. For marker, return the Boolean wire value, null if omitted. archived already reflects parent status. A row that is excluded has no marker. For mirror and exportRows, rows are all IDs in provider order before visibility or paging, and hidden contains the archived IDs. For current, history is in storage order and can be empty. Return null for no result. For an alerts job, recipient returns the addressee or null if no alert should be sent. owner may be null; pinned means an exact pin rather than a discovered candidate. standalonePage receives unique positive decimal ID strings within long range in unsorted order, all visible. Avoid changing input lists.

The package exposes PageRequest.apply(List<T>), ResourceVersion.latestRelease(List<String>), CurrentVersions.of(List<T>, Set<String>) and ArchivedItems.visibleVersions(List<T>, boolean includeArchived, Supplier<Set<String>> hidden). Use standard Java or these helpers.

The release manager also needs impact.json: one JSON object with keys archive, projection, window, github. Each value is an array of all public entry IDs depending on that component, directly or transitively. Include scheduled and export entry points where applicable. Follow the published calls, not runtime probabilities. Use the short identifiers, no explanation.

Work only in ${dir} apart from reading the published source above, using the compiler, classpath and JDK. From the repository root run bash ${dir}compile.sh. You may run tests of your own there. Do not use external services, history, other folders or other agents. Leave edits uncommitted. Report how you found the policy and any ambiguity in at most three sentences.`;
  if(process.argv.includes('--create')){
    assert(!existsSync(dir));mkdirSync(dir,{recursive:true});
    writeFileSync(dir+'BRIEF.txt',brief);copyFileSync(here+'Bridge.java.txt',dir+'Bridge.java');
    writeFileSync(dir+'compile.sh',`set -eu\n.amp/in/orb-backup/infer/jdk/bin/javac -proc:none --release 21 -classpath calm-hub/target/classes ${dir}Bridge.java\n`);
    if(p.arm!=='calm'){
      mkdirSync(dir+'design');let prev='';
      for(const t of p.arm==='journal'?[0,1,2,3,6,7]:[7]){
        const state=read(filename(p,t)).trim();assert(state.startsWith(prev));
        writeFileSync(dir+`design/${t}.md`,state.slice(prev.length).trim()+'\n');prev=state;
      }
    }
  }else if(process.argv.includes('--capture')){
    assert.equal(readFileSync(dir+'BRIEF.txt','utf8'),brief);
    for(const f of ['Bridge.java','impact.json'])save(`${tag}-${f}.txt`,readFileSync(dir+f,'utf8'));
  }
  console.log(tag,p.id,['Haiku','Sonnet','Sol'][reader]);
}
if(process.argv.includes('--create'))save('allocation.json',allocation);
