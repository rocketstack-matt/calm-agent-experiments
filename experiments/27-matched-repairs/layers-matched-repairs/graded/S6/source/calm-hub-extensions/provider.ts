// The HTTP side that the lens services share. Each service bundles this file into its own dist.
import { createHash, createPublicKey, verify, type JsonWebKeyInput, type KeyObject } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

/** The body that CALM Hub builds for a `hubData` route. */
export interface LensInput {
    hubApi: 0;
    document: Record<string, unknown>;
    conventions?: Record<string, { convention: unknown } | undefined>;
    linked?: Record<string, unknown>;
}

export type Project = (input: LensInput, query: URLSearchParams) => unknown;

/** A refusal whose message is safe to send to the caller. */
export class ProviderError extends Error {
    constructor(
        readonly status: number,
        message: string
    ) {
        super(message);
    }
}

const MAX_BODY_BYTES = 8 * 1024 * 1024;
const CLOCK_SKEW_SECONDS = 5;
const ROUTE = /^\/lens\/[^/]+\/[^/]+\/[^/]+$/;

type Jwk = JsonWebKeyInput['key'] & { kid?: string };

function verifier(audience: string, hubUrl: string, issuer: string) {
    const keys = new Map<string, KeyObject>();
    let fetchedAt = 0;
    /** jti → expiry, so that an assertion works once. */
    const used = new Map<string, number>();

    async function key(kid: string): Promise<KeyObject | undefined> {
        // An unknown kid can mean a rotated key. Refetch, but not for every bad token.
        if (!keys.has(kid) && Date.now() - fetchedAt > 5000) {
            const response = await fetch(`${hubUrl.replace(/\/+$/, '')}/api/calm/auth/jwks`, {
                redirect: 'error',
                signal: AbortSignal.timeout(5000),
            });
            if (!response.ok) throw new Error(`JWKS request failed with ${response.status}`);
            const jwks = (await response.json()) as { keys: Jwk[] };
            keys.clear();
            for (const jwk of jwks.keys) {
                if (jwk.kid) keys.set(jwk.kid, createPublicKey({ key: jwk, format: 'jwk' }));
            }
            fetchedAt = Date.now();
        }
        return keys.get(kid);
    }

    return async (token: string | undefined, method: string, target: string, body: Buffer): Promise<void> => {
        const refuse = (reason: string) => new ProviderError(401, `Invalid Hub identity: ${reason}`);
        const parts = token?.split('.');
        if (!parts || parts.length !== 3) throw refuse('no assertion');
        let header: Record<string, unknown>;
        let claims: Record<string, unknown>;
        try {
            header = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
            claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
        } catch {
            throw refuse('not a token');
        }
        const algorithm = header.alg;
        if (header.typ !== 'calm-ext+jwt' || (algorithm !== 'RS256' && algorithm !== 'ES256')) throw refuse('wrong type');
        const publicKey = typeof header.kid === 'string' ? await key(header.kid) : undefined;
        if (!publicKey || publicKey.asymmetricKeyType !== (algorithm === 'RS256' ? 'rsa' : 'ec')) throw refuse('unknown key');
        const signed = Buffer.from(`${parts[0]}.${parts[1]}`);
        const signature = Buffer.from(parts[2], 'base64url');
        const options = algorithm === 'ES256' ? { key: publicKey, dsaEncoding: 'ieee-p1363' as const } : publicKey;
        if (!verify('sha256', signed, options, signature)) throw refuse('bad signature');

        const now = Date.now() / 1000;
        if (claims.iss !== issuer) throw refuse('wrong issuer');
        if (![claims.aud].flat().includes(audience)) throw refuse('wrong audience');
        if (typeof claims.exp !== 'number' || claims.exp + CLOCK_SKEW_SECONDS < now) throw refuse('expired');
        if (typeof claims.iat !== 'number' || claims.iat - CLOCK_SKEW_SECONDS > now) throw refuse('not yet valid');
        if (claims.htm !== method) throw refuse('wrong method');
        if (claims.htp !== target) throw refuse('wrong path');
        const hash = body.length > 0 ? createHash('sha256').update(body).digest('base64url') : undefined;
        if (claims.bdh !== hash) throw refuse('wrong body');
        for (const [id, expiry] of used) if (expiry < now) used.delete(id);
        if (typeof claims.jti !== 'string' || used.has(claims.jti)) throw refuse('already used');
        used.set(claims.jti, claims.exp + CLOCK_SKEW_SECONDS);
    };
}

async function readBody(request: IncomingMessage): Promise<Buffer> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request) {
        size += (chunk as Buffer).length;
        if (size > MAX_BODY_BYTES) throw new ProviderError(413, 'The request is too large');
        chunks.push(chunk as Buffer);
    }
    return Buffer.concat(chunks);
}

function send(response: ServerResponse, status: number, body: unknown) {
    response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
}

export function createProvider(id: string, project: Project, env: NodeJS.ProcessEnv = process.env): Server {
    let check: ReturnType<typeof verifier> | undefined;
    if (env.CALM_OPEN_ACCESS !== 'true') {
        if (!env.CALM_HUB_URL || !env.CALM_HUB_ISSUER) {
            throw new Error('Set CALM_HUB_URL and CALM_HUB_ISSUER, or CALM_OPEN_ACCESS=true for isolated testing');
        }
        check = verifier(id, env.CALM_HUB_URL, env.CALM_HUB_ISSUER);
    }
    return createServer(async (request, response) => {
        try {
            const url = new URL(request.url ?? '/', 'http://provider');
            if (!ROUTE.test(url.pathname)) throw new ProviderError(404, 'Unknown route');
            if (request.method !== 'POST') throw new ProviderError(405, 'Method not allowed');
            const body = await readBody(request);
            await check?.(
                request.headers['x-calm-hub-identity'] as string | undefined,
                request.method,
                request.url!,
                body
            );
            let input: LensInput;
            try {
                input = JSON.parse(body.toString()) as LensInput;
            } catch {
                throw new ProviderError(400, 'The body is not JSON');
            }
            if (input?.hubApi !== 0 || !input.document || typeof input.document !== 'object') {
                throw new ProviderError(400, 'The body needs hubApi 0 and a document');
            }
            send(response, 200, await project(input, url.searchParams));
        } catch (error) {
            if (error instanceof ProviderError) return send(response, error.status, { error: error.message });
            console.error(error);
            send(response, 500, { error: 'The lens failed' });
        }
    });
}

export function serve(id: string, project: Project, defaultPort: number) {
    const host = process.env.HOST || '127.0.0.1';
    const server = createProvider(id, project);
    server.listen(Number(process.env.PORT || defaultPort), host, () => {
        const address = server.address();
        console.log(`${id} listening on ${host}:${typeof address === 'object' && address ? address.port : ''}`);
    });
}

/** Cuts text to the limit of the lens schema. */
export const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** The limits of the lens schema. A diagram over them cannot be drawn. */
export function checkSize(graph: { nodes: unknown[]; edges: unknown[]; groups: unknown[] }) {
    if (graph.nodes.length > 500 || graph.edges.length > 2000 || graph.groups.length > 200) {
        throw new ProviderError(422, 'The architecture is too large for this lens');
    }
}
