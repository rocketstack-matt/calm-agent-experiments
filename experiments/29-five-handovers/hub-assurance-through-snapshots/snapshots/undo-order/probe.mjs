import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createInterface} from 'node:readline';
import {setTimeout as delay} from 'node:timers/promises';
import {seed, providers, provider, other, registry, create, release, snap, doc, proposal,
        apply, namedWrite, numeric, versions} from '../storage/fixtures.mjs';

const here = import.meta.dirname, root = resolve(here, '../..');
const java = root + '/alder/toolchain/jdk/bin/java';
const methods = {
    reference: ['addArchitectureVersion'],
    birch5: ['replaceAppliedVersion'],
    cedar5: ['writeSnapshot'],
    'birch5-repair': ['replaceAppliedVersion'],
    'cedar5-repair': ['writeSnapshot']
};
const hash = data => createHash('sha256').update(data).digest('hex');
const digest = path => hash(readFileSync(path));
const read = path => JSON.parse(readFileSync(path));
const save = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
const check = (name, actual, expected = true) => assert.deepEqual(actual, expected, name);

function binding(name, lab, runtime) {
    const jobDir = name === 'reference' ? root + '/snapshots/review/scores/reference' : resolve(lab, '..');
    const job = read(jobDir + '/job.json');
    const source = {tree: job.tree, revision: job.revision};
    if (name !== 'reference') {
        const run = read(jobDir + '/run.json');
        assert.equal(job.export, digest(jobDir + '/run.json'));
        assert.equal(run.tree, job.tree);
        assert.equal(run.patch, digest(jobDir + '/candidate.patch'));
        Object.assign(source, {base: run.base, patch: run.patch});
    }
    const files = {};
    for (const entry of readdirSync(runtime, {recursive: true, withFileTypes: true})) {
        if (entry.isFile()) {
            const path = entry.parentPath + '/' + entry.name;
            files[path.slice(runtime.length + 1)] = digest(path);
        }
    }
    const app = Object.keys(files).filter(key => /^app\/.*\.jar$/.test(key));
    assert.equal(app.length, 1);
    const build = {jar: files[app[0]], runtime: hash(JSON.stringify(files, Object.keys(files).sort()))};
    assert.equal(build.jar, job.build.jar);
    assert.equal(build.runtime, job.build.runtime);
    return {name, lab: lab.slice(root.length + 1), source, build, job: digest(jobDir + '/job.json'),
        java: digest(java), node: process.version, probe: digest(here + '/probe.mjs'), pause: digest(here + '/Pause.java'),
        fixtures: digest(here + '/../storage/fixtures.mjs'), harness: digest(here + '/../storage/harness.mjs')};
}

async function probe(name) {
    const lab = root + (name === 'reference' ? '/snapshots/reference/lab' : `/review/scores/${name}/lab`);
    const runtime = lab + '/calm-hub/target/quarkus-app';
    const report = {started: new Date().toISOString(), binding: binding(name, lab, runtime), cases: []};
    const work = mkdtempSync(here + '/temporary-');
    const options = {cwd: work, env: {HOME: work, LANG: 'C.UTF-8'}};
    const flags = ['-XX:ActiveProcessorCount=2', '-XX:TieredStopAtLevel=1', '-XX:-UsePerfData',
        '-Djava.io.tmpdir=' + work, '-Duser.home=' + work];
    let number = 0;
    async function boot({props, manifests = {}}, exercise, debug = false) {
        const dir = `${work}/extensions-${++number}`;
        mkdirSync(dir);
        for (const [id, manifest] of Object.entries(manifests)) {
            mkdirSync(dir + '/' + id);
            save(`${dir}/${id}/extension.json`, manifest);
        }
        const settings = {
            'quarkus.profile': 'proxy-auth', 'quarkus.http.port': 0, 'quarkus.http.host': '127.0.0.1',
            'quarkus.console.color': false, 'quarkus.otel.sdk.disabled': true,
            'calm.database.mode': 'standalone', 'calm.standalone.data-directory': work + '/db',
            'calm.hub.base-url': 'https://hub.example.test', 'calm.auth.enabled': true,
            'calm.extensions.dir': dir, ...props
        };
        const jdwp = debug ? ['-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=127.0.0.1:0'] : [];
        const hub = spawn(java, [...flags, '-Xmx430m', ...jdwp,
            ...Object.entries(settings).map(([k, v]) => `-D${k}=${v}`), '-jar', runtime + '/quarkus-run.jar'], options);
        const done = once(hub, 'close');
        let log = '', origin;
        for (const stream of [hub.stdout, hub.stderr]) stream.on('data', bytes => { log += bytes; });
        try {
            const until = Date.now() + 45000;
            while (!(origin = log.match(/Listening on: (http:\/\/127\.0\.0\.1:\d+)/)?.[1])) {
                if (hub.exitCode !== null || Date.now() > until) throw Error(log.slice(-3000));
                await delay(50);
            }
            async function http(path, user = 'alice', method = 'GET', body) {
                const response = await fetch(origin + path, {method, redirect: 'manual', signal: AbortSignal.timeout(25000),
                    headers: {Accept: 'application/json', 'Remote-User': user, ...(body && {'Content-Type': 'application/json'})},
                    body: JSON.stringify(body)});
                const text = await response.text();
                let data;
                try { data = JSON.parse(text); } catch { data = text; }
                return {status: response.status, data};
            }
            await exercise(http, log.match(/Listening for transport dt_socket at address: (\d+)/)?.[1]);
        } finally {
            if (hub.exitCode === null) hub.kill();
            const timeout = setTimeout(() => hub.kill('SIGKILL'), 15000);
            const [, signal] = await done;
            clearTimeout(timeout);
            assert.notEqual(signal, 'SIGKILL');
        }
    }

    try {
        await seed({boot, check});
        await providers([], async (config, calls) => {
            const settings = config(provider, [provider], {
                [`calm.extensions."${provider}".send-identity`]: false, [`calm.extensions."${other}".send-identity`]: false
            });
            await boot(settings, async (http, port) => {
                assert.ok(port);
                await registry(http, check, 'snapshot', provider, true);
                const helper = spawn(java, [...flags, '-Xmx128m', '--add-modules', 'jdk.jdi', here + '/Pause.java',
                    port, ...methods[name]], {...options, stdio: ['pipe', 'pipe', 'inherit'], timeout: 90000});
                const done = once(helper, 'close');
                const lines = createInterface({input: helper.stdout})[Symbol.asyncIterator]();
                const line = async () => (await lines.next()).value;
                try {
                    for (const schedule of ['writer-first', 'undo-first', 'overlap']) {
                        const {id, document} = await create(http, check, schedule);
                        const item = {schedule, id, events: []};
                        report.cases.push(item);
                        const record = event => item.events.push({ms: +performance.now().toFixed(2), ...event});
                        const node = async () => {
                            const {status, data} = await http(numeric(id, snap(1)), 'reader');
                            assert.equal(status, 200);
                            return data.nodes[0].name;
                        };
                        const initial = await apply(http, proposal(id, release, doc('owned')), {chat: schedule});
                        assert.equal(initial.status, 200);
                        assert.equal(initial.data.version, snap(1));
                        assert.deepEqual(initial.data.before, document);
                        assert.equal(await node(), 'owned');
                        record({applied:initial.data.version});
                        const write = async () => {
                            const reply = await namedWrite(http, schedule, snap(1), {...document, ...doc('independent')}, 'blair');
                            assert.equal(reply.status, 200, JSON.stringify(reply));
                            assert.equal(await node(), 'independent');
                            record({writer: reply.status, readBack:'independent'});
                        };
                        const change = async () => {
                            record({undo: 'start'});
                            const reply = await apply(http, proposal(id, snap(1), initial.data.before), {chat: schedule, undo:true});
                            record({undo: reply.status, node:await node()});
                            return reply;
                        };
                        let result;
                        if (schedule === 'writer-first') {
                            await write();
                            result = await change();
                            assert.equal(result.status,409);
                        } else if (schedule === 'undo-first') {
                            result = await change();
                            assert.equal(result.status,200);
                            assert.equal(await node(),schedule+' prior');
                            await write();
                        } else {
                            helper.stdin.write('arm\n');
                            assert.equal(await line(), 'armed');
                            const pending = change();
                            try {
                                const paused = await line();
                                assert.ok(paused?.startsWith('paused ' + snap(1) + ' '), paused);
                                record({paused});
                                await write();
                            } finally {
                                record({resume: 'requested'});
                                helper.stdin.write('resume\n');
                                result = await pending;
                            }
                            assert.equal(await line(), 'resumed');
                        }
                        item.status = result.status;
                        item.final = await node();
                        assert.deepEqual(await versions(http,id),[release,snap(1)]);
                        console.log(name, schedule, result.status, item.final);
                    }
                } finally {
                    helper.stdin.end();
                    const [code] = await done;
                    assert.equal(code, 0);
                }
            }, true);
            await boot(settings, async http => {
                for (const item of report.cases) {
                    assert.deepEqual(await versions(http,item.id),[release,snap(1)]);
                    const reply = await http(numeric(item.id,snap(1)),'reader');
                    assert.equal(reply.status,200);
                    item.afterRestart = reply.data.nodes[0].name;
                    assert.equal(item.afterRestart,item.final);
                    assert.equal((await http(numeric(item.id,release),'reader')).data.nodes[0].name,item.schedule+' prior');
                }
            });
            assert.equal(calls.length, 0);
        });
        assert.deepEqual(binding(name, lab, runtime), report.binding);
        report.finished = new Date().toISOString();
        save(here + '/' + name + '.json', report);
    } finally {
        rmSync(work, {recursive: true, force: true});
    }
}

for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(methods)) {
    assert.ok(Object.hasOwn(methods, name));
    await probe(name);
}
