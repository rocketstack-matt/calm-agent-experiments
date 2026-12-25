/**
 * The HTTP side of a lens service: one read-only POST route that accepts a call only with a CALM Hub identity
 * assertion for this extension, this request and this body.
 */
import { createHash, createPublicKey, verify, type KeyObject, type webcrypto } from 'node:crypto';
import { createServer, type IncomingMessage, type Server } from 'node:http';

/** A refusal that reaches the user. */
export class LensError extends Error {
    constructor(
        public readonly status: number,
        message: string
    ) {
        super(message);
    }
}

export interface LensRequest {
    namespace: string;
    query: URLSearchParams;
    /** The body that CALM Hub built. */
    body: { document?: unknown; conventions?: Record<string, unknown>; linked?: Record<string, unknown> };
}

export interface ServiceOptions {
    /** The extension id, which is the audience of the assertion. */
    id: string;
    project: (request: LensRequest) => unknown | Promise<unknown>;
    env?: NodeJS.ProcessEnv;
}

const MAX_BODY_BYTES = 2 * 1024 * 1024;
const KEY_REFRESH_MS = 10_000;
const CLOCK_SKEW_SECONDS = 5;

interface Trust {
    issuer: string;
    jwksUrl: string;
}

function trustFrom(env: NodeJS.ProcessEnv): Trust | undefined {
    if (env.CALM_OPEN_ACCESS === 'true') return undefined;
    const { CALM_HUB_ISSUER: issuer, CALM_HUB_URL: url } = env;
    if (!issuer || !url) {
        throw new Error('Set CALM_HUB_URL and CALM_HUB_ISSUER, or CALM_OPEN_ACCESS=true for isolated testing');
    }
    return { issuer, jwksUrl: `${url.replace(/\/+$/, '')}/api/calm/auth/jwks` };
}

function verifier(id: string, trust: Trust) {
    let keys = new Map<string, KeyObject>();
    let fetchedAt = 0;

    const keyFor = async (kid: string): Promise<KeyObject | undefined> => {
        if (!keys.has(kid) && Date.now() - fetchedAt > KEY_REFRESH_MS) {
            const reply = await fetch(trust.jwksUrl, { redirect: 'error', signal: AbortSignal.timeout(5000) });
            if (!reply.ok) throw new LensError(503, 'The CALM Hub keys are not available');
            const set = (await reply.json()) as { keys: (webcrypto.JsonWebKey & { kid: string })[] };
            keys = new Map(set.keys.map((key) => [key.kid, createPublicKey({ key, format: 'jwk' })]));
            fetchedAt = Date.now();
        }
        return keys.get(kid);
    };

    return async (token: string | undefined, method: string, target: string, body: Buffer): Promise<void> => {
        const refuse = () => new LensError(401, 'A valid CALM Hub identity assertion is required');
        const [header, payload, signature, extra] = (token ?? '').split('.');
        if (!header || !payload || !signature || extra !== undefined) throw refuse();
        const decode = (part: string) => {
            try {
                return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as Record<string, unknown>;
            } catch {
                throw refuse();
            }
        };
        const { alg, kid, typ } = decode(header);
        if (typ !== 'calm-ext+jwt' || (alg !== 'RS256' && alg !== 'ES256') || typeof kid !== 'string') throw refuse();
        const key = await keyFor(kid);
        if (!key || key.asymmetricKeyType !== (alg === 'RS256' ? 'rsa' : 'ec')) throw refuse();
        const signed = Buffer.from(`${header}.${payload}`);
        const valid = verify(
            'sha256',
            signed,
            alg === 'ES256' ? { key, dsaEncoding: 'ieee-p1363' } : key,
            Buffer.from(signature, 'base64url')
        );
        if (!valid) throw refuse();
        const claims = decode(payload);
        const digest = body.length ? createHash('sha256').update(body).digest('base64url') : undefined;
        if (
            claims.iss !== trust.issuer ||
            claims.aud !== id ||
            typeof claims.exp !== 'number' ||
            claims.exp + CLOCK_SKEW_SECONDS < Date.now() / 1000 ||
            claims.htm !== method ||
            claims.htp !== target ||
            claims.bdh !== digest
        ) {
            throw refuse();
        }
    };
}

async function read(request: IncomingMessage): Promise<Buffer> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request) {
        size += (chunk as Buffer).length;
        if (size > MAX_BODY_BYTES) throw new LensError(413, 'The request body is too large');
        chunks.push(chunk as Buffer);
    }
    return Buffer.concat(chunks);
}

export function createLensServer({ id, project, env = process.env }: ServiceOptions): Server {
    const trust = trustFrom(env);
    const check = trust && verifier(id, trust);

    return createServer(async (request, response) => {
        const send = (status: number, value: unknown, headers: Record<string, string> = {}) => {
            response.writeHead(status, { 'Content-Type': 'application/json', ...headers });
            response.end(JSON.stringify(value));
        };
        try {
            const target = request.url ?? '/';
            const url = new URL(target, 'http://lens.invalid');
            const match = /^\/lens\/([^/]+)\/(?:architectures|patterns)\/[^/]+$/.exec(url.pathname);
            if (!match) throw new LensError(404, 'Unknown route');
            if (request.method !== 'POST') return send(405, { error: 'Method not allowed' }, { Allow: 'POST' });
            const raw = await read(request);
            const token = request.headers['x-calm-hub-identity'];
            await check?.(Array.isArray(token) ? undefined : token, request.method, target, raw);
            let body: LensRequest['body'];
            try {
                body = JSON.parse(raw.toString('utf8'));
            } catch {
                throw new LensError(400, 'The body is not JSON');
            }
            if (!body || typeof body.document !== 'object' || body.document === null) {
                throw new LensError(400, 'The body has no document');
            }
            send(200, await project({ namespace: decodeURIComponent(match[1]), query: url.searchParams, body }));
        } catch (error) {
            if (error instanceof LensError) return send(error.status, { error: error.message });
            console.error(error);
            send(500, { error: 'The projection failed' });
        }
    });
}

/** Starts the service on HOST and PORT, loopback by default. */
export function serve(options: ServiceOptions, defaultPort: number): void {
    const host = process.env.HOST || '127.0.0.1';
    const server = createLensServer(options);
    server.listen(Number(process.env.PORT || defaultPort), host, () => {
        const address = server.address();
        const port = typeof address === 'object' && address ? address.port : defaultPort;
        console.log(`${options.id} lens listening on http://${host}:${port}`);
    });
    for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => server.close(() => process.exit(0)));
}
