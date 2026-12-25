import { createServer, type IncomingMessage } from 'node:http';
import { createHash, createPublicKey, verify } from 'node:crypto';

export interface HubContext {
    hubApi: 0;
    document: {
        title?: string;
        nodes?: Array<{ 'unique-id': string; 'node-type': string; name?: string; description?: string; details?: { 'detailed-architecture'?: string } }>;
        relationships?: Array<{ 'unique-id': string; description?: string; protocol?: string; 'relationship-type': {
            connects?: { source: { node: string }; destination: { node: string } };
            interacts?: { actor: string; nodes: string[] };
            'composed-of'?: { container: string; nodes: string[] };
            'deployed-in'?: { container: string; nodes: string[] };
        } }>;
    };
    conventions?: Record<string, { convention: unknown }>;
    linked?: Record<string, unknown>;
}

export async function verifyIdentity(request: IncomingMessage, body: Buffer, audience: string) {
    if (process.env.CALM_OPEN_ACCESS === 'true') return;
    const assertion = request.headers['x-calm-hub-identity'];
    if (typeof assertion !== 'string') throw new Error('Hub assertion required');
    const parts = assertion.split('.');
    if (parts.length !== 3) throw new Error('Invalid assertion');
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    if (header.typ !== 'calm-ext+jwt' || !['RS256', 'ES256'].includes(header.alg) || typeof header.kid !== 'string') throw new Error('Invalid assertion');
    const issuer = process.env.CALM_HUB_ISSUER;
    const hub = process.env.CALM_HUB_URL;
    if (!issuer || !hub) throw new Error('Hub verification configuration required');
    const now = Math.floor(Date.now() / 1000);
    const url = new URL(request.url!, 'http://provider');
    const query = url.search.slice(1).split('&').filter(Boolean).sort((a, b) => a.split('=')[0] < b.split('=')[0] ? -1 : a.split('=')[0] > b.split('=')[0] ? 1 : 0).join('&');
    const relative = url.pathname + (query ? `?${query}` : '');
    if (claims.iss !== issuer || claims.aud !== audience || !Number.isInteger(claims.exp) || !Number.isInteger(claims.iat)
        || claims.exp <= now || claims.iat > now + 5 || claims.exp - claims.iat > 300 || claims.exp <= claims.iat
        || claims.htm !== request.method || claims.htp !== relative || claims.hubApi !== 0 || claims.route !== 'lens' || claims.scope !== 'read'
        || typeof claims.sub !== 'string' || typeof claims.auth !== 'boolean' || typeof claims.jti !== 'string'
        || claims.ns !== decodeURIComponent(url.pathname.split('/')[2])
        || claims.bdh !== createHash('sha256').update(body).digest('base64url')) throw new Error('Invalid assertion');
    const response = await fetch(`${hub.replace(/\/$/, '')}/api/calm/auth/jwks`, { signal: AbortSignal.timeout(5000), redirect: 'error' });
    if (!response.ok) throw new Error('Cannot verify Hub assertion');
    const jwks = await response.json() as { keys: Array<Record<string, unknown>> };
    const jwk = jwks.keys.find(key => key.kid === header.kid && (key.alg === undefined || key.alg === header.alg)
        && (header.alg === 'RS256' ? key.kty === 'RSA' : key.kty === 'EC' && key.crv === 'P-256'));
    if (!jwk) throw new Error('Unknown Hub key');
    const key = createPublicKey({ key: jwk, format: 'jwk' });
    if (!verify('sha256', Buffer.from(`${parts[0]}.${parts[1]}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(parts[2], 'base64url'))) throw new Error('Invalid signature');
}

export function serve(id: string, project: (context: HubContext, query: URLSearchParams, namespace: string) => unknown | Promise<unknown>) {
    const server = createServer(async (request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.setHeader('Cache-Control', 'no-store');
        const url = new URL(request.url!, 'http://provider');
        if (!/^\/lens\/[A-Za-z0-9.-]+\/(architectures|patterns)\/[A-Za-z0-9._~-]+$/.test(url.pathname)) {
            response.writeHead(404).end('{"error":"Not found"}'); return;
        }
        if (request.method !== 'POST') { response.writeHead(405, { Allow: 'POST' }).end(); return; }
        try {
            const chunks: Buffer[] = [];
            let size = 0;
            for await (const chunk of request) {
                size += chunk.length;
                if (size > 1048576) { response.writeHead(413).end('{"error":"Request too large"}'); return; }
                chunks.push(chunk);
            }
            const body = Buffer.concat(chunks);
            try { await verifyIdentity(request, body, id); }
            catch { response.writeHead(401).end('{"error":"Invalid Hub identity"}'); return; }
            if (!/^application\/(?:json|[^;]+\+json)(?:;|$)/i.test(request.headers['content-type'] ?? '')) throw new Error('JSON required');
            const context = JSON.parse(body.toString()) as HubContext;
            if (context.hubApi !== 0 || !context.document || typeof context.document !== 'object'
                || (context.document.nodes !== undefined && !Array.isArray(context.document.nodes))
                || (context.document.relationships !== undefined && !Array.isArray(context.document.relationships))) throw new Error('Invalid Hub context');
            const result = await project(context, url.searchParams, url.pathname.split('/')[2]);
            response.writeHead(200).end(JSON.stringify(result));
        } catch { response.writeHead(400).end('{"error":"Invalid lens request"}'); }
    });
    server.listen(Number(process.env.PORT ?? 8081), process.env.HOST ?? '127.0.0.1', () => {
        const address = server.address();
        if (address && typeof address !== 'string') process.stdout.write(JSON.stringify({ listening: address.port }) + '\n');
    });
    return server;
}
