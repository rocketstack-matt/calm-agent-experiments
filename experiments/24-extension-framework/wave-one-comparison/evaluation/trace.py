from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess,re,json
root=Path(__file__).resolve().parent
def trace(d):
    jar=next((d/'lab/calm-hub/target/quarkus-app/app').glob('*.jar'))
    names=subprocess.check_output(['jar','tf',jar],text=True).splitlines()
    keep=[n[:-6].replace('/','.') for n in names if re.fullmatch(r'org/finos/calm/(?:extensions/Extension(?:ProxyResource|ProxyRoute(?:\$ProxyExecutor)?|Tools|McpTools|Proxy)|resources/(?:ExtensionResource|ExtensionProxyResource|DecoratorResource)|mcp/tools/(?:DecoratorTools|ExtensionTools))\.class',n)]
    out=subprocess.check_output(['javap','-p','-c','-classpath',jar,*keep],text=True)
    links={}
    for line in out.splitlines():
        match=re.search(r'class org.finos.calm.([\w.$]+)',line)
        if match and line.startswith('public '):current=match[1];links[current]=[]
        dest=re.search(r'invoke\w+.*?// (?:Interface)?Method org/finos/calm/((?:extensions|services|store)/[\w$]+\.\w+):',line)
        if dest and dest[1] not in links[current]:links[current].append(dest[1])
    ui=d/'lab/calm-hub-ui/src'
    refs=[str(f.relative_to(ui))+':'+str(n) for f in ui.rglob('*.tsx') if '.test.' not in f.name and '.spec.' not in f.name for n,line in enumerate(f.read_text().splitlines(),1) if re.search(r'<DeploymentPanel[\s/>]',line)]
    (d/'results/trace.json').write_text(json.dumps({'calls':links,'panel':refs,'panelFile':(ui/'visualizer/components/reactflow/DeploymentPanel.tsx').exists()},indent=2)+'\n')
    print(d.name,refs,{k:[t for t in v if re.search(r'\.(create|update|dispatch|authorize|authorise|forward|invoke|call)',t)] for k,v in links.items()},flush=True)
with ThreadPoolExecutor(3) as pool:list(pool.map(trace,sorted((root/'scores').iterdir())))
