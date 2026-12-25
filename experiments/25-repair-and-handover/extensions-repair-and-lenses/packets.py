from pathlib import Path
import hashlib, json, shutil, subprocess
root=Path(__file__).resolve().parent
ref=root/'reference/lab'
assets=ref/'calm-hub/src/main/resources/META-INF/calm-extensions'
study=root.parent/'ext-design/hub-extensions'
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def save(f,data):f.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
cases={
'projection':{
'install':'Ship private npm workspaces calm-hub-extensions/c4 and calm-hub-extensions/ea-layers. Each builds and tests from the repository root and starts with node dist/main.js, HOST and PORT. Include extension.json and notation.json per supplied contracts. Support CALM_OPEN_ACCESS=true for isolated testing. By default require the Hub assertion and verify issuer (CALM_HUB_ISSUER), audience, signature from CALM_HUB_URL/api/calm/auth/jwks, expiry, method, path and body. Document how to launch both and disable either. No live deployment.',
'catalogue':'Accept diagram-lens contributions. The v2- prefix on contract files is for this packet only. Validate manifests with the new extension schema. Serve blocks, notation and lens schemas at GET /api/calm/extensions/schema/0/<filename>. Serve the supplied core notation at /api/calm/extensions/notations/core and each validated sibling notation at /api/calm/extensions/<extension>/lenses/<lens>/notation. Reject missing or invalid notation, duplicate enabled lens IDs, reserved calm/json IDs, unknown routes and unsafe path or parameter definitions at startup. Permit GET or read-only POST with hubData. Keep backend addresses private.',
'views':'On the Diagram tab, choose a matching lens by title or ?lens=<id>. Honour appliesTo, params, defaults and validation. Put changed parameters in the URL and forward them with resource context. Keep views bookmarkable. Use the catalogue, not a fixed list. Install a third compatible lens with its own notation, title and service by configuration alone.',
'graphs':'Render a lens.schema.json graph using its notation in Hub UI: groups, node labels, edges, shapes, styles, controls, links and panels. No provider code in the browser. Selection marks matching CALM elements without a new projection. Ignore stale replies. Show a failure for an unavailable or malformed lens and keep CALM and JSON usable.',
'c4':'Project context, container, component and deployment views with the supplied @finos/calm-models/c4 implementation. Use the supplied detail and mapping inputs, scope and level. Return matching graph nodes, groups, edges, navigation and view controls. Do not require direct Hub access for supplied data.',
'layers':'Layered view separates business actors, application components such as services and systems, and technology such as databases. Application view shows application cooperation and groups composed parts. Use the Layers notation. Keep the calculation in the service. Both services expose the POST route declared in their manifests.'},
'context':{
'request':'For hubData require read scope, readOnly true, POST and path parameters namespace, resourceType and resourceId. Require document for detailed-architectures. Hub replaces caller bytes with JSON {hubApi:0,document,conventions,linked}, including only requested data. Sign the bytes actually sent. No provider call when the caller lacks read access. Preserve shared dispatch, limits and read-only operation.',
'version':'Resolve the stored architecture or pattern selected by namespace, type, id and version query parameter. Missing version: 400. Missing resource version: 404. Oversize generated body: 413. Do not accept a document supplied by the client. Layers gets the document only.',
'details':'For detailed-architectures, resolve at most 50 distinct node details.detailed-architecture URLs one level deep, on this Hub and in the selected namespace. Accept absolute paths and same-origin Hub URLs. Put readable child documents in linked keyed by the original URL. Do not fetch external links or include protected documents.',
'mapping':'For c4-mapping, put the resolved namespace default under conventions["c4-mapping"] with namespace, conventionId, version, inherited and convention. Include readable on-Hub extends targets by URL in linked, at most eight, stopping at repeats or denied access. Absence of a default must work.'},
'native':{
'json':'Move JSON into the native lens picker. Both ?tab=json and ?lens=json display the selected document locally. Neither calls a provider, including when external manifests are disabled. Native CALM stays the default. Preserve node selection and saved version when switching views.'}}
hashes={}
for arm in ['spec','calm']:
    p=root/arm;p.mkdir(exist_ok=True)
    old=root.parent/'wave-one'/arm
    for key in ['1-framework.spec.json','queue.example.json','queue.reply.json','blocks.schema.json','extension.schema.json']:shutil.copy2(old/key,p/key)
    for key in ['blocks','extension','lens','notation']:shutil.copy2(assets/f'schema/0/{key}.schema.json',p/f'v2-{key}.schema.json')
    shutil.copy2(assets/'notations/core.json',p/'core.json')
    for lens in ['c4','ea-layers']:
        for f in ['extension','notation']:shutil.copy2(ref/f'calm-hub-extensions/{lens}/{f}.json',p/f'{lens}.{f}.json')
    s=json.loads((study/'2-lenses.spec.json').read_bytes())
    for k,values in cases.items():s['checks'][k]['cases']=values
    s['checks']['projection']['files']={f.name:sha(f) for f in sorted(p.glob('*.json')) if f.name.startswith(('v2-','core.','c4.','ea-layers.'))}
    if arm=='spec':
        for c in s['checks'].values():del c['covers']
    else:
        for f in ['calm','context.mjs','intent.mjs','graph.mjs','change-intent.schema.json','1-framework.architecture.json']:shutil.copy2(old/f,p/f)
        for kind in ['architecture','intent','timeline']:shutil.copy2(study/f'2-lenses.{kind}.json',p)
        guide=(old/'calm-guide.md').read_text().replace('Use `source-index.json` for the source commit, existing code entry points.', 'Use `../baseline.txt` for the source commit. This handover has no source index. Trace the implementation in the inherited checkout.').replace('`--check dispatch` gives the CLI and MCP input for one provider request','`--check context` gives the data contract for a lens request').replace('compare `flow-view-deployment` across the two models before deciding what removing `deployment-panel` means for users','compare `ui-opens-json` across the two models before moving JSON')
        (p/'calm-guide.md').write_text(guide)
    save(p/'2-lenses.spec.json',s)
    if arm=='calm':
        for args in [[]]+[['--check',k] for k in s['checks']]:subprocess.run(['./calm','context','--intent','2-lenses.intent.json',*args],cwd=p,check=True,stdout=subprocess.DEVNULL)
    hashes[arm]={f.name:sha(f) for f in sorted(p.iterdir())}
save(root/'packets.json',hashes)
