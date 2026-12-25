from pathlib import Path
import hashlib, json, shutil, subprocess, os, concurrent.futures
root=Path(__file__).resolve().parent
b=root.parent/'accept'
repo=root.parents[3]
packet=root.parents[1]/'artifacts/wave-1-agent'
pin='f5898a249c8a0b056a25ba511c8974a4a65684da'
def git(path,*args):return subprocess.check_output(['git','-C',path,*args],text=True).strip()
def put(path,data):path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def freeze(path):return {str(f.relative_to(path)):digest(f) for f in sorted(path.rglob('*')) if f.is_file()}
teams={'A':('Sol','spec'),'B':('Haiku','calm'),'C':('Sonnet','calm'),'D':('Haiku','spec'),'E':('Sonnet','spec'),'F':('Sol','calm')}
base=root/'seed';base.mkdir()
with subprocess.Popen(['git','-C',repo,'archive',pin],stdout=subprocess.PIPE) as stream:
    subprocess.run(['tar','xf','-','-C',base],stdin=stream.stdout,check=True)
    assert stream.wait()==0
for path in ['calm-hub/decisions','calm/architecture']:shutil.rmtree(base/path)
git(base,'init','-q','-b','experiment/framework')
git(base,'add','-f','.')
git(base,'-c','core.hooksPath=/dev/null','commit','-qm','test: isolate pre-extension sources for replay')
head=git(base,'rev-parse','HEAD')
for key in ['spec','calm']:
    dest=root/key;dest.mkdir()
    for f in packet.iterdir():
        if key=='calm' or f.name in ['1-framework.spec.json','queue.example.json','queue.reply.json','extension.schema.json','blocks.schema.json']:
            shutil.copy2(f,dest/f.name)
    spec=json.loads((dest/'1-framework.spec.json').read_bytes())
    if key=='spec':
        for v in spec['checks'].values():v.pop('covers')
        put(dest/'1-framework.spec.json',spec)
    else:
        idx=json.loads((dest/'source-index.json').read_bytes());idx['proposed-adrs']=[];put(dest/'source-index.json',idx)
        for file,old,new in [('intent.mjs',"...Object.values(source.sources),source['proposed-adrs']","...Object.values(source.sources)"),('context.mjs','the ID mapping and proposed ADRs. They give rationale, not additional scope.','the ID mapping.'),('calm-guide.md','existing code entry points and architecture decision records (ADRs)','existing code entry points')]:
            path=dest/file;assert old in path.read_text();path.write_text(path.read_text().replace(old,new))
        subprocess.run(['./calm','context','--intent','1-framework.intent.json'],cwd=dest,check=True,stdout=subprocess.DEVNULL)
    for name in ['base-build','base-java','base-startup']:
        data=json.loads((b/'results'/(name+'.json')).read_bytes());data.pop('specSha256',None);put(dest/(name+'.json'),data)
    (dest/'baseline.txt').write_text(f'''Historical export {pin}; your isolated Git baseline {head}. The experiment excludes separate Hub decisions and project architecture documents. No further documents are needed. Accepted-base refers to the supplied source tree. The contract is 1-framework.spec.json plus its referenced schemas and examples. The packet is external to the product: ship any required runtime resources within the checkout.
Baseline passed on Java 21, Node 26.15.1: CLI 1113, Hub UI 2275, selected Java 217. See attached base reports. Dependencies, schemas and baseline JS builds provided. Run commands in src. Source ../env.sh to set Java and tool paths. Use npm run build:cli, npm run build:calm-hub-ui, ./mvnw -B -ntp -pl calm-hub -am -Pserver-only -Dquarkus.profile=proxy-auth -DskipTests package. Use at most two test workers and private ephemeral ports. No Docker. mongod available. For Maven tests use -Dquarkus.http.test-port=0 and disable Mongo dev services when providing a private instance. No external dependencies on a live Hub or identity provider.
''')
def seed(name):
    work=root/name;work.mkdir();src=work/'src'
    shutil.copytree(base,src,symlinks=True)
    for folder in (b/'base').rglob('node_modules'):
        if 'node_modules' in folder.parent.parts:continue
        target=src/folder.relative_to(b/'base');target.parent.mkdir(parents=True,exist_ok=True)
        subprocess.run(['cp','-a',folder,target],check=True)
    for folder in ['calm-hub/target/calm-schemas','calm-hub-ui/build','calm-models/dist','calm-widgets/dist','shared/dist','calm-diagram/dist','cli/dist']:
        if (b/'base'/folder).exists():shutil.copytree(b/'base'/folder,src/folder,symlinks=True)
    assert not git(src,'status','--porcelain'),git(src,'status','--porcelain')[:150]
    shutil.copytree(root/teams[name][1],work/'packet')
    (work/'toolchain').mkdir()
    (work/'toolchain'/'jdk').symlink_to(repo/'sandbox/d18-builds/jdk')
    (work/'toolchain'/'mongod').symlink_to(b/'bin/mongod')
    (work/'env.sh').write_text('export JAVA_HOME="$(pwd)/../toolchain/jdk"\nexport PATH="$JAVA_HOME/bin:$(pwd)/../toolchain:$PATH"\nexport JAVA_TOOL_OPTIONS="-XX:ActiveProcessorCount=2 -Xmx1600m" HUSKY=0\n')
    print(name,head,flush=True)
with concurrent.futures.ThreadPoolExecutor(3) as pool:list(pool.map(seed,teams))
put(root/'inputs.json',dict(pin=pin,head=head,teams=teams,inputs={k:freeze(root/k) for k in ['spec','calm']},evaluator=digest(packet.parent/'wave-1-acceptance.zip')))
