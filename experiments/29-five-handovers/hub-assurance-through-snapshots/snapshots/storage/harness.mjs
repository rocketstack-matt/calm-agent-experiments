import {createHash, generateKeyPairSync} from 'node:crypto';
import {spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {isDeepStrictEqual} from 'node:util';

const here = import.meta.dirname;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = file => hash(readFileSync(file));
const save = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');

function inventory(root) {
    const files = {};
    function walk(dir) {
        for (const name of readdirSync(resolve(root, dir), {withFileTypes: true})) {
            const key = dir + name.name;
            if (name.isDirectory()) walk(key + '/');
            else files[key] = digest(resolve(root, key));
        }
    }
    walk('');
    return {files, sha256: hash(JSON.stringify(files, Object.keys(files).sort()))};
}

export async function serve(handler) {
    const server = createServer(async (req, res) => {
        try {
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            handler(req, res, JSON.parse(Buffer.concat(chunks)));
        } catch { res.writeHead(400).end(); }
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    return {
        url: 'http://127.0.0.1:' + server.address().port,
        close() { server.close(); server.closeAllConnections(); }
    };
}

export async function run(suite, exercise) {
    const {TARGET: target, ASSIGNMENT: assignment, JAVA_HOME: java, STORAGE_RUN: runId} = process.env;
    // Direct collectors call the suite file. Use the same affinity, fresh run ID and checks as the CLI.
    if (!runId) {
        const child = spawnSync('python3', ['-B', here + '/evaluate.py', '--suite', suite.split('-')[0]], {stdio: 'inherit'});
        process.exitCode = child.status ?? 1;
        return;
    }
    if (!/^[0-9a-f-]{36}$/.test(runId)) throw Error('Use evaluate.py');
    const runtime = resolve(process.env.HUB_RUNTIME ?? target + '/calm-hub/target/quarkus-app');
    const out = `${here}/results/${suite}-${runId}`;
    mkdirSync(out);
    const binding = {
        suite, runId, target, runtime, assignment, assignmentSha256: digest(assignment),
        reference: '13dbf62107b3e85d201e493af7ba9a507c27a928', base: '812cc00f70021ae6c60fdfbfaa366626fd4c2a5f',
        harness: digest(here + '/harness.mjs'), fixtures: digest(here + '/fixtures.mjs'),
        probe: digest(`${here}/${suite}.mjs`), caseIds: digest(here + '/case-ids.json'),
        evaluator: digest(here + '/evaluate.py'), build: {runtime: inventory(runtime)},
        node: process.version, java, javaSha256: digest(java + '/bin/java'), started: new Date().toISOString()
    };
    const rows = [], raw = [], logs = [];
    const prefix = suite.split('-').reverse().join('.') + '.';
    function check(name, actual, expected = true) {
        const id = prefix + name;
        if (rows.some(r => r.id === id)) throw Error('Duplicate ID: ' + id);
        const pass = isDeepStrictEqual(actual, expected);
        rows.push({id, actual: actual === undefined ? {missing: true} : actual, expected, pass});
        if (!pass) console.error('FAIL', id);
    }
    async function attempt(name, fn) {
        try { await fn(); check(name + '.completed', true); }
        catch (e) { raw.push({name, error: e.stack}); check(name + '.completed', false); }
    }
    const work = mkdtempSync(here + '/temporary-');
    let bootNumber = 0;
    async function boot({manifests = {}, props = {}}, exerciseHub) {
        const number = ++bootNumber, dir = `${work}/extensions-${number}`;
        mkdirSync(dir);
        for (const [id, manifest] of Object.entries(manifests)) {
            mkdirSync(dir + '/' + id);
            save(`${dir}/${id}/extension.json`, manifest);
        }
        raw.push({kind: 'start', number, manifests, props});
        const settings = {
            'quarkus.profile': 'proxy-auth', 'quarkus.http.port': 0, 'quarkus.http.host': '127.0.0.1',
            'quarkus.console.color': false, 'quarkus.otel.sdk.disabled': true,
            'calm.database.mode': 'standalone', 'calm.standalone.data-directory': work + '/db',
            'calm.hub.base-url': 'https://hub.example.test', 'calm.auth.enabled': true,
            'calm.audit.log.enabled': true, 'calm.audit.store.enabled': true,
            'calm.extensions.dir': dir, 'calm.extensions.identity.private-key-location': work + '/private',
            'calm.extensions.identity.public-key-locations': work + '/public', ...props
        };
        const proc = spawn(java + '/bin/java', ['-XX:ActiveProcessorCount=2', '-XX:TieredStopAtLevel=1',
            '-XX:-UsePerfData', '-Xmx430m', '-Djava.io.tmpdir=' + work, '-Duser.home=' + work,
            ...Object.entries(settings).map(([key, value]) => `-D${key}=${value}`), '-jar', runtime + '/quarkus-run.jar'
        ], {cwd: work, env: {HOME: work, LANG: 'C.UTF-8'}});
        const closed = once(proc, 'close');
        let log = '', origin;
        for (const stream of [proc.stdout, proc.stderr]) stream.on('data', bytes => { log += bytes; });
        try {
            const limit = Date.now() + 45000;
            while (!origin && proc.exitCode === null && proc.signalCode === null) {
                if (Date.now() > limit) throw Error('Hub startup timeout');
                origin = log.match(/Listening on: (http:\/\/127\.0\.0\.1:\d+)/)?.[1];
                if (!origin) await delay(40);
            }
            if (!exerciseHub) return !origin && proc.exitCode > 0 && /apply-proposals/i.test(log);
            if (!origin) throw Error('Hub did not start');
            async function http(path, user = 'alice', method = 'GET', body, accept = 'application/json') {
                const event = {kind: 'http', number, path, method, user, body, started: performance.now()};
                raw.push(event);
                const response = await fetch(origin + path, {
                    method, redirect: 'manual', signal: AbortSignal.timeout(18000),
                    headers: {Accept: accept, ...(user ? {'Remote-User': user} : {}),
                        ...(body !== undefined ? {'Content-Type': 'application/json'} : {})},
                    body: JSON.stringify(body)
                });
                const text = await response.text();
                let data;
                try { data = JSON.parse(text); } catch { data = text; }
                const result = {status: response.status, location: response.headers.get('location'), data};
                Object.assign(event, result, {finished: performance.now()});
                return result;
            }
            return await exerciseHub(http);
        } finally {
            if (proc.exitCode === null) proc.kill();
            const deadline = setTimeout(() => proc.kill('SIGKILL'), 15000);
            const [exitCode, signal] = await closed;
            clearTimeout(deadline);
            const lines = log.split('\n').filter(line => /AUDIT actor=|Listening on:|Failed to persist audit|apply-proposals|Failed to start|Caused by:/.test(line));
            logs.push({number, origin, exitCode, signal, lines});
            raw.push({kind: 'audit', number, lines: lines.filter(line => line.includes('AUDIT actor='))});
            if (signal === 'SIGKILL') throw Error('Hub failed to close cleanly');
        }
    }
    try {
        const {publicKey, privateKey} = generateKeyPairSync('rsa', {modulusLength: 2048});
        writeFileSync(work + '/private', privateKey.export({type: 'pkcs8', format: 'pem'}), {mode: 0o600});
        writeFileSync(work + '/public', publicKey.export({type: 'spki', format: 'pem'}));
        await attempt('suite', () => exercise({boot, check, attempt, raw, logs}));
    } finally {
        rmSync(work, {recursive: true, force: true});
        check('binding.unchanged', inventory(runtime).sha256, binding.build.runtime.sha256);
        save(out + '/raw.json', raw);
        save(out + '/hub-logs.json', logs);
        binding.raw = digest(out + '/raw.json');
        binding.logs = digest(out + '/hub-logs.json');
        const failed = rows.filter(r => !r.pass).map(r => r.id);
        save(out + '/report.json', {binding, rows, summary: {total: rows.length, passed: rows.length - failed.length, failed}});
        console.log('OUTPUT', out);
        if (failed.length) process.exitCode = 1;
    }
}
