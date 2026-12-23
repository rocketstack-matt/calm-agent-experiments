import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,copyFileSync,cpSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {output,unpack} from './prepare.mjs';
import {probe} from './probes.mjs';
export const lab=dirname(fileURLToPath(import.meta.url)),home=join(output,'hub');
export const read=path=>readFileSync(path,'utf8');
const {hub}=JSON.parse(read(join(lab,'drift.json')));
export const [client,domain]=hub.paths,spec=client.replace('.ts','.spec.ts');
export const service=domain.replace('domain/ResourceVersion.java','services/MappingControllerService.java');
const endpoint={...hub.newEndpoint,parent:'69195d7588f3acde49b07e82d4ea7527fea52b46'};
export const inputs={expired:null,text:'latest.md',calm:'latest.architecture.json'};
export const trials=[
  {name:'Namespace',...hub.history[1],ids:{expired:'larch',calm:'pearl'},brief:`Add createPersonalNamespace() to CalmHubClient for PUT /api/calm/me/namespace. Hub returns the personal namespace, including its name. Return {name, created, location}. A 201 creates a namespace, a 200 means the caller already owns it. Use the Location header or fall back to /api/calm/namespaces/{name}. Keep the client's usual error handling.`},
  {name:'Extensions',...hub.history[2],ids:{calm:'topaz',expired:'aspen'},brief:`Add listExtensions() to CalmHubClient. GET /api/calm/extensions returns enabled extensions in the usual values envelope. Expose the list in Hub order. Type the returned extensions with id: string, hubApi: number and optional version: string. Leave additional fields intact. Follow the client's usual handling of missing values, invalid envelopes and HTTP errors. Leave the proxy and CLI out of scope.`},
  {name:'Conventions',...hub.history[3],ids:{expired:'hazel',calm:'cedar'},brief:`Support pulling conventions. Add getConventionVersions(namespace: string, conventionType: string, id: number): Promise<string[]> to CalmHubClient. GET /api/calm/namespaces/{namespace}/conventions/{conventionType}/{id}/versions returns version strings in the usual values envelope, oldest first. Keep the returned order and follow the client's usual handling of invalid envelopes and HTTP errors. Leave the CLI out of scope.`},
  {name:'Latest read',...endpoint,ids:{text:'lapis',expired:'maple',calm:'dune'},brief:`Implement the version selection for the new unversioned GET of a named resource in CALM Hub. For the numeric stores, given the ordered list of versions (oldest first), return the latest version, or null if none exists. GitHub clone HEAD and HTTP handling are separate. The service team has isolated this decision in Resolver.java for this exercise. Implement its select method and add focused tests in Smoke.java only. The snapshot has the Hub sources for reference. Run bash check.sh from the snapshot root. No full Hub build is needed.`},
  {name:'Control IDs',...hub.history[4],ids:{calm:'pine',expired:'agate'},brief:`Align HubControlSummary with the IDs now sent by Hub for controls and control configurations. A supplied id is a string, including for old numeric identifiers. Keep it optional. Align the focused fixtures and expectations. Leave unrelated summaries alone.`}
];
export const template=`import java.util.List;
import org.finos.calm.domain.*;
class Resolver {
    static String select(List<String> versions) {
        throw new UnsupportedOperationException();
    }
}
`;
export const smoke=`import java.util.List;
class Smoke {
    public static void main(String[] args) {
        assert Resolver.select(List.of()) == null;
        assert "1.1.0".equals(Resolver.select(List.of("1.0.0", "1.1.0")));
    }
}
`;
export const javaRoot=join(dirname(output),'infer/jdk/bin');
export const javaCheck=`set -eu
if test -d ../../../infer/jdk/bin; then export PATH="$PWD/../../../infer/jdk/bin:$PATH"; fi
javac -proc:none -d classes ${domain} Resolver.java Smoke.java
java -ea -cp classes Smoke
`;
export const wrapper=id=>`Coding task in a disposable source snapshot. Work only in /home/user/workspace/repo/.amp/in/orb-backup/trials/hub/${id}. Read BRIEF.md there and implement it. If that directory has DIRECTION.* at its root, read it as agreed architecture for this task. Use only this snapshot and the provided test command, no Git, network, other directories, installs or delegation. Other experiments are running independently. Leave the patch in place, no commits or submissions. Report the behaviour chosen, source of the decision and focused test result in under 100 words.`;
export const isJava=t=>t.sha===endpoint.sha;
export const brief=t=>t.brief+(isJava(t)?'':`\n\nImplement just this part in ${client}. Update ${spec} with focused tests. Leave other files alone. Run \`../node_modules/.bin/vitest run ${spec} --coverage.enabled=false\` from this snapshot. Only dependencies for this focused run are installed.`)+'\n';
export const baseline=t=>join(home,'start-'+t.sha.slice(0,8));
export function prepare(t){
  const base=baseline(t);
  assert.equal(execFileSync('git',['rev-parse',t.sha+'^'],{encoding:'utf8'}).trim(),t.parent);
  unpack(t.parent,base);
  for(const file of [client,spec]){
    const merge=execFileSync('git',['merge-file','-p',join(home,'iris',file),join(home,'merged',file),join(base,file)]);
    writeFileSync(join(base,file),merge);
  }
  if(isJava(t))for(const [key,body] of Object.entries({'Resolver.java':template,'Smoke.java':smoke,'check.sh':javaCheck}))writeFileSync(join(base,key),body);
  writeFileSync(join(base,'BRIEF.md'),brief(t));
  for(const [arm,id] of Object.entries(t.ids)){
    const dest=join(home,id);
    assert(!existsSync(dest));
    cpSync(base,dest,{recursive:true});
    if(inputs[arm])copyFileSync(join(lab,inputs[arm]),join(dest,inputs[arm].replace('latest','DIRECTION')));
  }
}
if(process.argv[1]===fileURLToPath(import.meta.url))for(const t of trials){
  prepare(t);
  const rows=await probe('hub','start-'+t.sha.slice(0,8));
  assert(rows.every(x=>x.pass));
  if(!isJava(t))execFileSync('../node_modules/.bin/vitest',['run',spec,'--coverage.enabled=false'],{cwd:baseline(t)});
  console.log(t.name,'ready');
}
