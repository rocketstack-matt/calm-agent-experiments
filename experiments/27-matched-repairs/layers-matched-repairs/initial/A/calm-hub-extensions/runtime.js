import http from 'node:http';
import { createHash, createPublicKey, verify } from 'node:crypto';

const usedIdentities = new Map();

export async function authenticate(request, bytes, audience, env = process.env) {
    if (env.CALM_OPEN_ACCESS === 'true') return;
    if (!env.CALM_HUB_URL || !env.CALM_HUB_ISSUER) throw new Error('Hub identity configuration required');
    const token = request.headers['x-calm-hub-identity'];
    if (typeof token !== 'string' || token.length > 16384) throw new Error('Identity required');
    const pieces = token.split('.');
    if (pieces.length !== 3) throw new Error('Invalid identity');
    const header = JSON.parse(Buffer.from(pieces[0], 'base64url'));
    const claims = JSON.parse(Buffer.from(pieces[1], 'base64url'));
    if (header.typ !== 'calm-ext+jwt' || !['RS256', 'ES256'].includes(header.alg) || typeof header.kid !== 'string') throw new Error('Invalid identity');
    const url = new URL(request.url, 'http://provider');
    const sorted = [...url.searchParams.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    const encode = value => encodeURIComponent(value).replace(/[!'()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
    const path = url.pathname + (sorted.length ? '?' + sorted.map(([k, v]) => `${encode(k)}=${encode(v)}`).join('&') : '');
    const now = Math.floor(Date.now() / 1000);
    if (typeof claims.auth !== 'boolean' || claims.ns !== decodeURIComponent(url.pathname.split('/')[2] ?? '') || Object.hasOwn(claims, 'dom')) throw new Error('Invalid checked scope');
    if (claims.iss !== env.CALM_HUB_ISSUER || claims.aud !== audience || !Number.isInteger(claims.exp) || !Number.isInteger(claims.iat) || claims.exp <= now || claims.iat > now + 5 || claims.exp - claims.iat > 300 || claims.exp <= claims.iat || claims.htm !== request.method || claims.htp !== path || claims.hubApi !== 0 || claims.scope !== 'read' || claims.route !== 'lens' || typeof claims.sub !== 'string' || !claims.sub || typeof claims.jti !== 'string' || !claims.jti || claims.bdh !== createHash('sha256').update(bytes).digest('base64url')) throw new Error('Invalid identity binding');
    const response = await fetch(`${env.CALM_HUB_URL.replace(/\/$/, '')}/api/calm/auth/jwks`, { redirect: 'error', signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error('Identity keys unavailable');
    const jwks = await response.json();
    const key = jwks.keys?.find(key => key.kid === header.kid && (!key.alg || key.alg === header.alg) && (!key.use || key.use === 'sig') && key.kty === (header.alg === 'RS256' ? 'RSA' : 'EC'));
    if (!key || (header.alg === 'ES256' && key.crv !== 'P-256') || !verify('sha256', Buffer.from(`${pieces[0]}.${pieces[1]}`), { key: createPublicKey({ key, format: 'jwk' }), ...(header.alg === 'ES256' ? { dsaEncoding: 'ieee-p1363' } : {}) }, Buffer.from(pieces[2], 'base64url'))) throw new Error('Invalid signature');
    for (const [id, expiry] of usedIdentities) if (expiry <= now) usedIdentities.delete(id);
    const identity = `${claims.iss}\u0000${audience}\u0000${claims.jti}`;
    if (usedIdentities.has(identity) || usedIdentities.size >= 10000) throw new Error('Identity already used or capacity exhausted');
    usedIdentities.set(identity, claims.exp);
}

export function serve(id, project) {
    const server = http.createServer(async (request, response) => {
        const send = (status, value) => { response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); response.end(JSON.stringify(value)); };
        const url = new URL(request.url, 'http://provider');
        const match = /^\/lens\/([^/]+)\/(architectures|patterns)\/([^/]+)$/.exec(url.pathname);
        if (!match) return send(404, { error: 'Route not found' });
        if (request.method !== 'POST') return send(405, { error: 'POST required' });
        const contentType = (request.headers['content-type'] ?? '').split(';')[0].trim();
        if (contentType !== 'application/json' && !contentType.endsWith('+json')) return send(415, { error: 'JSON required' });
        const chunks = []; let length = 0;
        try {
            for await (const chunk of request) { length += chunk.length; if (length > 1048576) return send(413, { error: 'Request too large' }); chunks.push(chunk); }
            const bytes = Buffer.concat(chunks);
            try { await authenticate(request, bytes, id); } catch { return send(401, { error: 'Invalid Hub identity' }); }
            const input = JSON.parse(bytes.toString('utf8'));
            if (input.hubApi !== 0 || !input.document || typeof input.document !== 'object' || Array.isArray(input.document)) return send(400, { error: 'Invalid Hub data' });
            send(200, await project(input, url.searchParams, decodeURIComponent(match[1])));
        } catch { send(400, { error: 'Invalid projection input' }); }
    });
    server.listen(Number(process.env.PORT ?? 8081), process.env.HOST ?? '127.0.0.1');
    return server;
}
