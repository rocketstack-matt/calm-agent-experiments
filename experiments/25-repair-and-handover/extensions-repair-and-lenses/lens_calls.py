"""Check the two new Java boundaries in compiled packages. These are static calls, not proof of data flow."""
import hashlib, json, re, subprocess, sys, zipfile
from pathlib import Path

root = Path(__file__).resolve().parent
for name in sys.argv[1:]:
    folder = root / ('reference' if name == 'reference' else 'scores/'+name)
    jar = next((folder / 'lab/calm-hub/target/quarkus-app/app').glob('*.jar'))
    with zipfile.ZipFile(jar) as z:
        classes = [s[:-6].replace('/', '.') for s in z.namelist() if re.fullmatch(
            r'org/finos/calm/extensions/(?:Extension(?:Proxy(?:Service)?|Dispatcher)|(?:Extension)?HubData)(?:\$\w+)?\.class',s)]
    calls = {}
    for cls in sorted(classes):
        code = subprocess.check_output(['javap','-p','-c','-classpath',jar,cls],text=True)
        edges = sorted(set(re.findall(r'invoke\w+.*?// (?:Interface)?Method org/finos/calm/((?:extensions/(?:Extension)?HubData|(?:services|store)/[\w/$]*?(?:Architecture|Pattern|Convention)\w*)\.\w+):',code)))
        if edges: calls[cls.split('.')[-1]] = edges
    report = {'appSha256':hashlib.sha256(jar.read_bytes()).hexdigest(),'calls':calls}
    (folder/'results/lens-calls.json').write_text(json.dumps(report,indent=2)+'\n')
    print(name,calls,flush=True)
