import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import Ajv from 'ajv/dist/2020.js';
import formats from 'ajv-formats';
const lab=import.meta.dirname, work=process.env.CANVAS_RUNS||join(process.cwd(),'sandbox/canvas-test');
const json=a=>JSON.stringify(a,null,2)+'\n', sha=s=>createHash('sha256').update(s).digest('hex');
const save=(file,s)=>{fs.mkdirSync(join(file,'..'),{recursive:true});fs.writeFileSync(file,s)};
const pin='31bbf33c1f4b4759bcaefb2bf39c60a0941002ef';
const names={hub:'Hub UI',drawing:'calm-diagram',host:'VS Code extension host',web:'Canvas webview',c4:'C4 extension',ea:'ea-layers extension',delivery:'Build and release automation',docs:'User documentation'};
names.backend='Hub Maven build';
const rules=[
  'Move ownership of layout, geometry, styles, reply validation, types, core notation and SVG drawing from Hub to @finos/calm-diagram/lens. Retire the private renderer. One implementation serves both hosts. Keep Hub working unchanged.',
  'No dependency from the shared renderer back to a host. Accept theme and overlay contributions as inputs. Keep routing, extension calls and decorator behaviour in Hub. Hosts own toolbars, keys and messages. React is a peer for shared components.',
  'A renderer-only fix must enter the builds and releases of both Hub and VS Code. Check workflow paths and both products’ release selection.',
  'Preserve both HTTP services. Keep extension.json and notation.json as the sources of truth for both hosts, with no manifest format change. Validate bundled notation. Use the existing diagram-lens reply, never code supplied by an extension at runtime.',
  'The existing optional Canvas feature system and canvas slot own a read-only lens switcher. The webview draws with the shared renderer. Disable changes to the underlying canvas while viewing a lens. Prefer ELK in a worker, with a main-thread fallback if unsupported.',
  'Run the C4 extension’s lens function in the extension host and reuse it in its HTTP service. Read the open unsaved document and local linked detailed architectures. Preserve level, scope and selection by CALM ID.',
  'Resolve c4.mapping like docify: workspace config, applicable connected Hub namespace default, then built-in default. No new setting. Resolve mapping extensions locally for local files. Keep the HTTP service’s host restrictions.',
  'Exchange typed messages, not projection logic in the webview. Use only bundled first-party lenses. No direct service calls, remote lenses, file writes or transmission of architecture data in this phase.',
  'Use the same route for ea-layers as C4. Run the extension’s lens function in the host and retain its HTTP wrapper. Document both lenses in the VS Code, C4 and extensions guides.'
];
const spec={id:'canvas-local/1',outcome:'An architect can switch between editing and the same read-only C4 and EA Layers views offered by Hub, on an unsaved local architecture in VS Code without needing a Hub. Show the lens controls. Honour workspace C4 mapping. Do not send the document away or change it. Keep Hub lenses working. Ship tests, build and release support and user docs.',
  extract:'Prepare for Canvas by making the Hub lens drawing reusable outside Hub, with no change for users. Keep the two HTTP services working. Do not add the Canvas feature yet.',
  integrate:'Deliver the local Canvas C4 view, including controls and mapping, on the inherited implementation. Do not enable Layers yet.',
  finish:'Deliver the local EA Layers view on the inherited implementation. Finish the whole outcome, including the docs and release support.',
  whole:'Deliver the entire outcome in one assignment. Choose the implementation and order of work.'};
const roles={extract:[10,4,0,2],integrate:[13,8,2,4],finish:[7,9,4,5],whole:[30,9,0,5]};
const edges=[['hub','drawing'],['backend','drawing'],['web','drawing'],['host','c4'],['host','ea']];
const edge=([a,b])=>({'unique-id':a+'-uses-'+b,'relationship-type':{connects:{source:{node:a},destination:{node:b}}}});
const arch=n=>({$schema:'https://calm.finos.org/release/1.4/meta/calm.json',metadata:{revision:pin,view:'Logical lens responsibilities. Links mean uses for lens delivery. The baseline is the intended starting point, not evidence of implementation.'},nodes:Object.entries(names).map(([id,name])=>({'unique-id':id,'node-type':'service',name,description:name})),relationships:[['web','host'],...edges.slice(0,n)].map(edge),controls:{parity:{description:'Consistent local and hosted views',requirements:[{'requirement-url':'https://calm.finos.org/release/1.4/meta/control-requirement.json',config:{'control-id':'parity',name:'View parity',description:'Keep both views consistent'}}]}}});
const ajv=new Ajv({strict:false,allErrors:true});formats(ajv);
for(const s of fs.readdirSync('node_modules/calm-schema-1.4/schema').filter(f=>f.endsWith('.json')))ajv.addSchema(JSON.parse(fs.readFileSync('node_modules/calm-schema-1.4/schema/'+s)));
ajv.addSchema(JSON.parse(fs.readFileSync(join(lab,'standard.json'))));
function valid(d){const v=ajv.getSchema(d.$schema);assert(v(d),JSON.stringify(v.errors))}
const models=['Haiku','Sonnet','Sol'],arms=['brief','indexed','calm','indexed+','calm+'];
const allocation=['w','s'].flatMap(route=>arms.flatMap(arm=>models.map(model=>({model,arm,route}))).sort((a,b)=>sha(json(a)).localeCompare(sha(json(b)))).map((a,i)=>({...a,id:route+String(i+1).padStart(2,'0')})));
const archive={};
const tools=['calm.mjs','plan.mjs','release.mjs','notation.mjs','preview.mjs','open.cjs','preview.sh','relationships.mjs'];
for(const [stage,[minutes,count,start,end]] of Object.entries(roles)){
  const baseline=arch(start),after=arch(end);
  const directions=Object.fromEntries(rules.slice(0,count).map((v,i)=>['D'+(i+1),v]));
  directions.D10='Hub Maven consumes calm-diagram/src/lens/core.json as the single source of core notation. Keep the original classpath and bytes. With the sibling present, process-resources must work even under -Pserver-only. With the source missing, Maven must stop by process-resources and identify the missing core.json. Do not support the experimental Hub-only Docker build. Keep clean npm installs working.';
  if(count>=8)directions.D11='A local mapping that inherits from a second local file (absolute file URI) must have the same effect as the merged mapping. For example a rule that hides actors must work both ways.';
  baseline.metadata.directions=after.metadata.directions=directions;valid(baseline);valid(after);
  const verify={control:'parity',given:{document:'A single unsaved service called Orders',hub:'offline for Canvas'},expect:{views:stage==='extract'?['unchanged Hub']:stage==='integrate'?['unchanged Hub','local C4']:['unchanged Hub','local C4','local Layers'],changedFile:false,documentSent:false}};
  verify.given.build={consumer:'backend-uses-drawing',source:'calm-diagram/src/lens/core.json',profile:'server-only'};
  verify.expect.classpath='META-INF/calm-extensions/notations/core.json';
  verify.expect.absent='reject-with-diagnostic';
  verify.expect.checks=['notation','lock','release','relationships','regression','lint',...(count>=8?['editor']:[])];
  const data={'baseline-sha256':sha(json(baseline)),spec:{id:spec.id,uri:'spec.json',sha256:sha(json(spec)),clauses:['#/outcome','#/'+stage]},intent:stage==='extract'?'prepare':'activate',environment:'local',modify:Object.keys(names).filter(k=>stage!=='extract'||!['web','host'].includes(k)),preserve:baseline.relationships.map(r=>r['unique-id']),add:edges.slice(start,end).map(edge),requires:[],verify};
  const intent={$schema:'https://calm.finos.org/standards/change-intent/1.0/change-intent.decorator.standard.json','unique-id':'canvas-'+stage,type:'change-intent','target-type':['architecture'],target:['baseline.architecture.json'],'applies-to':[...data.modify,...data.preserve],data};valid(intent);
  const prose=`# ${stage}: ${data.intent} in local\n\n${baseline.metadata.view}\n\nCommit ${pin}. Baseline ${data['baseline-sha256']}. Spec ${data.spec.id} ${data.spec.sha256}, ${data.spec.clauses.join(', ')}. No prerequisites.\n\n## Components\n\n${Object.entries(names).map(([k,v])=>`- ${k}: ${v}`).join('\n')}\n\nMay modify ${data.modify.join(', ')}. Preserve ${data.preserve.join(', ')}. Add ${data.add.map(r=>r['unique-id']).join(', ')}.\n\n## Decision index\n\n${Object.entries(directions).map(([id,text])=>`- [${id} ${text.split(' ').slice(0,3).join(' ')}](#${id.toLowerCase()})`).join('\n')}\n\n${Object.entries(directions).map(([id,text])=>`### ${id}\n\n${text}`).join('\n\n')}\n\n## Example\n\n${json(verify)}`;
  for(const d of Object.values(directions))assert(prose.includes(d));
  const common={'spec.json':json(spec),stage:stage+'\n','lock.mjs':fs.readFileSync(join(lab,'lock.mjs'),'utf8')};
  for(const arm of arms){
    const bundle={...common};let read='';
    if(arm.startsWith('calm')){bundle['baseline.architecture.json']=json(baseline);bundle['intent.decorator.json']=json(intent);read='Read sandbox/baseline.architecture.json and sandbox/intent.decorator.json. Follow the decisions for this step, including metadata.directions.'}
    if(arm.startsWith('indexed')){bundle['direction.md']=prose;read='Read sandbox/direction.md. Follow the decisions for this step.'}
    if(arm.endsWith('+'))read+=' Run node sandbox/calm.mjs intent check after building the relevant workspaces. It checks your current tree offline. Fix failures and rerun before you hand back. Do not change the checker or inputs.';
    bundle['job.md']=`${spec.outcome}\n\nYour task: ${spec[stage]}\n${read}\n\nUse the whole checkout. Implement working code, update tests and relevant documentation, and exercise the affected boundaries. Keep inherited work. Your time budget is up to ${minutes} minutes from starting, self-managed. Prioritise working changes and focused checks. Do not wait out the budget.\n\nUse only this checkout, no Git history, network, external repos, services, agents, installs, commits or pushes. Installed dependencies are shared read-only; the workspaces and their build outputs are private to you. Node 26 is installed. Models, widgets, shared and diagram start built. From this checkout root use npm workspace scripts with npm_config_offline=true GOMAXPROCS=2 RAYON_NUM_THREADS=2 and pass --maxWorkers=1 to Vitest. Avoid full monorepo checks. Keep scratch work and logs in this checkout’s sandbox. Leave all changes uncommitted. Report checks and gaps in under 80 words.\n`;
    bundle['job.md']=bundle['job.md'].replace('installs, commits','package installations, commits').replace('Installed dependencies','If dependencies change, refresh the lock only with node sandbox/lock.mjs (offline, no installed packages). No hand edits. For offline Maven use JAVA_HOME=$PWD/sandbox/jdk ./mvnw -o -B. Installed dependencies');
    archive[stage+'/'+arm]=bundle;
  }
  for(const [file,text] of Object.entries({...common,'baseline.architecture.json':json(baseline),'intent.decorator.json':json(intent),'target.architecture.json':json(after),'direction.md':prose,...Object.fromEntries(arms.map(arm=>[arm+'.txt',archive[stage+'/'+arm]['job.md']]))}))save(join(lab,'inputs',stage,file),text);
}
save(join(lab,'allocation.json'),json(allocation));
const hashes=Object.fromEntries([...['prepare.mjs','protocol.md','lock.mjs','follow.md','allocation.json','standard.json'],...fs.readdirSync(join(lab,'inputs'),{recursive:true}).filter(s=>s.includes('/')).sort().map(s=>'inputs/'+s)].map(file=>[file,sha(fs.readFileSync(join(lab,file)))]));
const digest=join(lab,'freeze.json');if(fs.existsSync(digest))assert.equal(json(hashes),fs.readFileSync(digest,'utf8'));else save(digest,json(hashes));
console.log('Frozen inputs',sha(json(hashes)));
for(const a of allocation){
  const stage=process.argv[2]==='initial'?a.route==='w'?'whole':'extract':process.argv[2];
  if(!stage||!roles[stage]||(['integrate','finish'].includes(stage)&&a.route!=='s')||(process.argv[3]&&!process.argv.slice(3).includes(a.id))) continue;
  const dir=join(work,a.id,'sandbox');
  for(const [file,text] of Object.entries(archive[stage+'/'+a.arm]))save(join(dir,file),text);
  if(!fs.existsSync(join(dir,'jdk')))fs.symlinkSync(process.env.JAVA_HOME,join(dir,'jdk'));
  if(a.arm.endsWith('+')){
    const checks=JSON.parse(fs.readFileSync(join(lab,'tools.json')));
    for(const f of tools){const text=fs.readFileSync(join(lab,f));assert.equal(sha(text),checks[f]);save(join(dir,f),text)}
    if(!fs.existsSync(join(dir,'code')))fs.symlinkSync(join(work,'VSCode-linux-x64/code'),join(dir,'code'));
    if(!fs.existsSync(join(work,a.id,'node_modules/playwright')))fs.symlinkSync(join(process.cwd(),'node_modules/playwright'),join(work,a.id,'node_modules/playwright'));
  }
  console.log(a.id,a.model,a.arm,stage);
}
