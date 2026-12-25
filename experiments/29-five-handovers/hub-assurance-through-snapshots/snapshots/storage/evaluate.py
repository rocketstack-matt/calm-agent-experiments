"""Replay storage contracts against a prebuilt Hub. Never install, compile or patch TARGET."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import uuid

HERE = Path(__file__).resolve().parent
RESULTS = HERE / 'results'
os.sched_setaffinity(0, sorted(os.sched_getaffinity(0))[:2])
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--target', type=Path, default=HERE.parent / 'reference/lab')
parser.add_argument('--assignment', type=Path, default=HERE.parent / 'design/5-snapshots.spec.json')
parser.add_argument('--suite', choices=['public', 'private', 'all'], default='public')
args = parser.parse_args()
target = Path(os.environ.get('TARGET', args.target)).resolve()
assignment = Path(os.environ.get('ASSIGNMENT', args.assignment)).resolve()
runtime = Path(os.environ.get('HUB_RUNTIME', target / 'calm-hub/target/quarkus-app')).resolve()
java = Path(os.environ.get('JAVA_HOME', HERE.parents[1] / 'alder/toolchain/jdk')).resolve()


def digest(file):
    with file.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def evaluate(suite):
    uid = str(uuid.uuid4())
    folder = RESULTS / f'{suite}-{uid}'
    if folder.exists():
        raise FileExistsError(folder)
    env = dict(PATH=os.environ['PATH'], JAVA_HOME=str(java), HUB_RUNTIME=str(runtime),
               TARGET=str(target), ASSIGNMENT=str(assignment), STORAGE_RUN=uid,
               UV_THREADPOOL_SIZE='2', LANG='C.UTF-8')
    sources = dict(harness=HERE/'harness.mjs', fixtures=HERE/'fixtures.mjs', evaluator=HERE/'evaluate.py',
                   caseIds=HERE/'case-ids.json', probe=HERE/(suite+'.mjs'), assignmentSha256=assignment,
                   javaSha256=java/'bin/java')
    hashes = {key: digest(path) for key, path in sources.items()}
    expected = json.loads(sources['caseIds'].read_text())[suite]
    process = subprocess.run(['node', sources['probe']], cwd=HERE, env=env)
    result = dict(suite=suite, runId=uid, exitCode=process.returncode, accepted=False)
    path = folder / 'report.json'
    if not path.is_file():
        return dict(result, error='No fresh report')
    report = json.loads(path.read_text())
    binding, rows = report['binding'], report['rows']
    ids = [r['id'] for r in rows]
    failed = [r['id'] for r in rows if r['pass'] is not True]
    summary = dict(total=len(ids), passed=len(ids)-len(failed), failed=failed)
    files = {str(p.relative_to(runtime)): digest(p) for p in runtime.rglob('*') if p.is_file()}
    bound = (binding['runId'] == uid and binding['suite'] == suite and binding['runtime'] == str(runtime)
             and binding['target'] == str(target) and binding['assignment'] == str(assignment)
             and all(binding[key] == hashes[key] == digest(file) for key, file in sources.items())
             and binding['build']['runtime']['files'] == files and 'quarkus-run.jar' in files
             and binding['raw'] == digest(folder/'raw.json') and binding['logs'] == digest(folder/'hub-logs.json'))
    complete = bool(expected) and sorted(expected) == sorted(ids) and len(ids) == len(set(ids))
    result.update(**summary, missingIds=sorted(set(expected)-set(ids)), unexpectedIds=sorted(set(ids)-set(expected)),
                  currentHarnessBinding=bound, report=str(path), reportSha256=digest(path),
                  accepted=bound and complete and not failed and process.returncode == 0 and report['summary'] == summary)
    (RESULTS / f'{suite}-latest.txt').write_text(str(folder) + '\n')
    return result


RESULTS.mkdir(exist_ok=True)
suites = ['public', 'private'] if args.suite == 'all' else [args.suite]
summary = [evaluate(name + '-storage') for name in suites]
output = RESULTS / f'evaluation-{uuid.uuid4()}.json'
output.write_text(json.dumps(summary, indent=2) + '\n')
print(output.read_text(), 'SUMMARY', output)
sys.exit(0 if all(r['accepted'] for r in summary) else 1)
