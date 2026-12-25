"""Run the same historical test filters on both revisions with a private MongoDB."""
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import json, subprocess, shutil, sys, xml.etree.ElementTree as ET
from history.runtime import Runtime

root=Path(__file__).resolve().parents[1]
which='TestNitriteArchitectureStoreShould,TestNitritePatternStoreShould,TestNitriteDecorator*Should,TestExtension*Should,TestDecorator*Should'
for name in sys.argv[1:]:
    with TemporaryDirectory(dir=root) as work:
        path=Path(work)
        (path/'cli').symlink_to(root/name/'cli',target_is_directory=True)
        for f in ['.mvn','mvnw','.nvmrc','package.json','pom.xml','calm-hub']:
            src=root/name/f
            if src.is_dir(): shutil.copytree(src,path/f)
            else: shutil.copy2(src,path/f)
        r=Runtime(SimpleNamespace(mongod=root/'bin/mongod',java=shutil.which('java')),path,'mongo')
        with r.mongo(), (root/f'{name}-java.log').open('w') as log:
            result=subprocess.run(['./mvnw','-B','-ntp','-f','calm-hub/pom.xml','-Pserver-only','-Dtest='+which,
                '-Dquarkus.http.test-port=0','-Dquarkus.http.test-host=127.0.0.1','-Dquarkus.mongodb.devservices.enabled=false',
                f'-Dquarkus.mongodb.connection-string=mongodb://127.0.0.1:{r.mongo_port}/?directConnection=true','test'],
                cwd=path,stdout=log,stderr=subprocess.STDOUT)
        suites=[]
        for xml in sorted((path/'calm-hub/target/surefire-reports').glob('TEST-*.xml')):
            suite=ET.parse(xml).getroot()
            suites.append({k:suite.get(k) for k in ['name','tests','errors','failures','skipped']})
        report=dict(code=result.returncode,filters=which,suites=suites)
        (root/f'results/{name}-java.json').write_text(json.dumps(report,indent=2)+'\n')
        print(name,len(suites),result.returncode,flush=True)
        if result.returncode or not suites: sys.exit(1)
