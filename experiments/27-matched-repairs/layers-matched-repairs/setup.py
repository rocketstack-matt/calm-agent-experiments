from pathlib import Path
import shutil, json, hashlib, sys
root=Path(__file__).resolve().parent
policy=root.parent/'lens-policy'
def load(p):return json.loads(p.read_text())
def save(p,x):p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def tree(p):return {str(f.relative_to(p)):sha(f) for f in sorted(p.rglob('*')) if f.is_file() and not {'dist','node_modules','checks.ndjson','report.md'}.intersection(f.parts)}
def clone(src,dest):shutil.copytree(src,dest,ignore=shutil.ignore_patterns('node_modules','dist','checks.ndjson','report.md'))
ext=Path('calm-hub-extensions'); sub=ext/'ea-layers'
def original(n):return root.parent/'extensions-next'/'scores'/('second'+n)/'lab'
def dep(p,n): (p/'node_modules').symlink_to(original(n)/'node_modules',target_is_directory=True)
def snapshot(n):
    src=original(n); dest=root/'initial'/n
    assert sha(src/sub/'dist/main.js')==load(policy/'results'/f'{n}.json')['provider']
    shutil.copytree(src/ext,dest/ext,ignore=shutil.ignore_patterns('c4','dist','node_modules','README.md'))
    for f in ['tsconfig.base.json','calm-hub-ui/src/extensions/lens.schema.json','calm-hub/src/main/resources/extensions/lens.schema.json']:
        if (src/f).is_file():
            (dest/f).parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src/f,dest/f)
    save(dest/'package.json',dict(name='provider-study',private=True,workspaces=[str(sub)]))
    return dest
def packets():
    for arm in ['index','calm']:
        g=root/'guides'/arm;g.mkdir(parents=True)
        if arm=='calm':
            for f in ['hub.architecture.json','repair.intent.json','layers.requirement.json']:shutil.copy2(policy/f,g/f)
            continue
        arch=load(policy/'hub.architecture.json');intent=load(policy/'repair.intent.json')['data']; lines=['# Hub responsibilities by ID']
        for kind in ['nodes','relationships','flows']:
            lines.append('## '+kind.title())
            for item in arch[kind]:
                lines.append('### '+item['unique-id']+'\n'+item.get('name','')+' '+item.get('node-type','')+' '+item['description'])
                for interface in item.get('interfaces',[]):lines.append('Interface '+interface['unique-id']+': '+interface['url'])
                rel=item.get('relationship-type',{})
                if 'connects' in rel:
                    def end(k):
                        x=rel['connects'][k];return x['node']+' '+', '.join(x.get('interfaces',[]))
                    lines.append('From '+end('source')+'to '+end('destination'))
                if 'composed-of' in rel:
                    r=rel['composed-of'];lines.append(r['container']+' contains '+', '.join(r['nodes']))
                for key,value in item.get('controls',{}).items():
                    lines.append('Control '+key+': '+value['description'])
                    for req in value['requirements']:
                        lines += [k+': '+str(v) for k,v in req['config'].items()]
                for t in item.get('transitions',[]):lines.append(f"{t['sequence-number']}. {t['relationship-unique-id']} ({t.get('direction','source-to-destination')}): {t['description']}")
        (g/'index.md').write_text('\n\n'.join(lines)+'\n'); spec=intent['spec']
        (g/'repair.md').write_text(f"# Repair Layers projection\n\nMaintain the indexed Hub architecture in isolated-hub-replay. Modify ea-layers. Preserve proxy-to-ea-layers. No additions or prerequisites. Baseline: {sha(g/'index.md')}.\n\nUse {spec['id']} in {spec['uri']} ({spec['sha256']}). Clauses: {', '.join(spec['clauses'])}.\n\nVerify this example:\n\n"+json.dumps(intent['verify'],indent=2)+'\n')
    p=root/'tools';p.mkdir();shutil.copy2(root/'runner.mjs',p/'verify.mjs');shutil.copy2(root/'transport.mjs',p)
    for f in ['v2-blocks.schema.json','v2-lens.schema.json']:shutil.copy2(policy/'schemas'/f,p/f)
    original_check=(policy/'check.mjs').read_text()
    (p/'judge.mjs').write_text("import {isDeepStrictEqual as equal} from 'node:util';\n"+original_check[original_check.index('const ordered='):original_check.index('export function findings')])
def assign(stage,choices=None):
    mapping={}
    for i,n in enumerate('AACCEEFF',1):
        run=stage+str(i);arm='index' if (i in (1,4,5,8))==(stage=='R') else 'calm';p=root/'jobs'/run
        base=root/'initial'/n if stage=='R' else root/'graded'/choices[n]/'source'
        clone(base,p);dep(p,n);clone(root/'tools',p/'tools');shutil.copy2(policy/'layers.spec.json',p)
        clone(root/'guides'/arm,p/'design')
        if stage=='S':
            for f in (p/'design').glob('repair.*'):f.unlink()
        nav=('Use design/index.md. Look up a component by ID and follow its incoming and outgoing relationships, flow steps and controls.' if arm=='index' else 'Use design/hub.architecture.json. Look up a node by unique-id and follow its incoming and outgoing relationships, flow transitions and controls.')
        (p/'GUIDE.md').write_text('# Project guide\n\n'+nav+' A control on a relationship applies to both ends. Flow direction describes message traffic. For a control with a profile, look it up in registry.json. Paths are relative to this workspace root.\n')
        save(p/'registry.json',{'layers-meaning/v1':'node tools/verify.mjs'})
        task=(root/(stage+'.md')).read_text().replace('REPAIR',('design/repair.md' if arm=='index' else 'design/repair.intent.json'))
        (p/'TASK.md').write_text(task+'\n'+(root/'common.md').read_text());mapping[run]=dict(arm=arm,n=n,source=n if stage=='R' else choices[n],initial=tree(p))
    for a,b in [(1,2),(3,4),(5,6),(7,8)]:
        def common(i):return {k:v for k,v in mapping[stage+str(i)]['initial'].items() if not k.startswith('design/') and k not in ['GUIDE.md','TASK.md']}
        assert common(a)==common(b)
    save(root/(stage+'.json'),mapping)
if __name__=='__main__':
    if sys.argv[1]=='R':
        for n in 'ACEF':snapshot(n)
        packets();assign('R')
    else:assign('S',load(root/'selection.json'))
