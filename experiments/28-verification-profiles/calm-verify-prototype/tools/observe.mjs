import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as pause } from 'node:timers/promises';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve as path } from 'node:path';
import kit from '../calm.cjs';

// Only the operator selects a built provider. The policy never supplies a process or host.
export async function observe(dir, policy) {
    const server = createServer();
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const port = server.address().port;
    server.close();
    await once(server, 'close');
    const url = `http://127.0.0.1:${port}`;
    const source = { binary: kit.sha(readFileSync(path(dir, 'dist/main.js'))) };
    const p = spawn(process.execPath, ['dist/main.js'], {
        cwd: dir,
        env: {
            HOST: '127.0.0.1',
            PORT: String(port),
            CALM_OPEN_ACCESS: 'true',
        },
        stdio: ['ignore', 'ignore', 'inherit'],
    });
    const rows = {};
    try {
        const until = Date.now() + 12000;
        while (true) {
            try {
                await fetch(url + '/health', {
                    signal: AbortSignal.timeout(500),
                });
                break;
            } catch (e) {
                if (p.exitCode !== null || Date.now() > until) throw e;
                await pause(40);
            }
        }
        for (const [id, { given }] of policy.cases) {
            const response = await fetch(
                `${url}/lens/payments/architectures/3?version=1.0.0&view=${encodeURIComponent(given.view)}`,
                {
                    method: 'POST',
                    redirect: 'error',
                    headers: { 'Content-Type': 'application/json' },
                    signal: AbortSignal.timeout(5000),
                    body: JSON.stringify({
                        hubApi: 0,
                        document: given.document,
                        linked: {},
                        conventions: {},
                    }),
                }
            );
            rows[id] = {
                status: response.status,
                data: await response.json().catch(() => null),
            };
        }
    } finally {
        if (p.exitCode === null) p.kill();
    }
    return { intent: policy.digest, source, rows };
}
if (process.argv[1] === import.meta.filename) {
    const [dir, intent, out] = process.argv.slice(2);
    const policy = kit.resolve(intent);
    writeFileSync(out, kit.encode(await observe(dir, policy)), { flag: 'wx' });
}
