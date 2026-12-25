// ../runtime.js
import http from "node:http";
import { createHash, createPublicKey, verify } from "node:crypto";
var usedIdentities = /* @__PURE__ */ new Map();
async function authenticate(request, bytes, audience, env = process.env) {
  if (env.CALM_OPEN_ACCESS === "true") return;
  if (!env.CALM_HUB_URL || !env.CALM_HUB_ISSUER) throw new Error("Hub identity configuration required");
  const token = request.headers["x-calm-hub-identity"];
  if (typeof token !== "string" || token.length > 16384) throw new Error("Identity required");
  const pieces = token.split(".");
  if (pieces.length !== 3) throw new Error("Invalid identity");
  const header = JSON.parse(Buffer.from(pieces[0], "base64url"));
  const claims = JSON.parse(Buffer.from(pieces[1], "base64url"));
  if (header.typ !== "calm-ext+jwt" || !["RS256", "ES256"].includes(header.alg) || typeof header.kid !== "string") throw new Error("Invalid identity");
  const url = new URL(request.url, "http://provider");
  const sorted = [...url.searchParams.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  const encode = (value) => encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  const path = url.pathname + (sorted.length ? "?" + sorted.map(([k, v]) => `${encode(k)}=${encode(v)}`).join("&") : "");
  const now = Math.floor(Date.now() / 1e3);
  if (typeof claims.auth !== "boolean" || claims.ns !== decodeURIComponent(url.pathname.split("/")[2] ?? "") || Object.hasOwn(claims, "dom")) throw new Error("Invalid checked scope");
  if (claims.iss !== env.CALM_HUB_ISSUER || claims.aud !== audience || !Number.isInteger(claims.exp) || !Number.isInteger(claims.iat) || claims.exp <= now || claims.iat > now + 5 || claims.exp - claims.iat > 300 || claims.exp <= claims.iat || claims.htm !== request.method || claims.htp !== path || claims.hubApi !== 0 || claims.scope !== "read" || claims.route !== "lens" || typeof claims.sub !== "string" || !claims.sub || typeof claims.jti !== "string" || !claims.jti || claims.bdh !== createHash("sha256").update(bytes).digest("base64url")) throw new Error("Invalid identity binding");
  const response = await fetch(`${env.CALM_HUB_URL.replace(/\/$/, "")}/api/calm/auth/jwks`, { redirect: "error", signal: AbortSignal.timeout(5e3) });
  if (!response.ok) throw new Error("Identity keys unavailable");
  const jwks = await response.json();
  const key = jwks.keys?.find((key2) => key2.kid === header.kid && (!key2.alg || key2.alg === header.alg) && (!key2.use || key2.use === "sig") && key2.kty === (header.alg === "RS256" ? "RSA" : "EC"));
  if (!key || header.alg === "ES256" && key.crv !== "P-256" || !verify("sha256", Buffer.from(`${pieces[0]}.${pieces[1]}`), { key: createPublicKey({ key, format: "jwk" }), ...header.alg === "ES256" ? { dsaEncoding: "ieee-p1363" } : {} }, Buffer.from(pieces[2], "base64url"))) throw new Error("Invalid signature");
  for (const [id, expiry] of usedIdentities) if (expiry <= now) usedIdentities.delete(id);
  const identity = `${claims.iss}\0${audience}\0${claims.jti}`;
  if (usedIdentities.has(identity) || usedIdentities.size >= 1e4) throw new Error("Identity already used or capacity exhausted");
  usedIdentities.set(identity, claims.exp);
}
function serve(id, project2) {
  const server = http.createServer(async (request, response) => {
    const send = (status, value) => {
      response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      response.end(JSON.stringify(value));
    };
    const url = new URL(request.url, "http://provider");
    const match = /^\/lens\/([^/]+)\/(architectures|patterns)\/([^/]+)$/.exec(url.pathname);
    if (!match) return send(404, { error: "Route not found" });
    if (request.method !== "POST") return send(405, { error: "POST required" });
    const contentType = (request.headers["content-type"] ?? "").split(";")[0].trim();
    if (contentType !== "application/json" && !contentType.endsWith("+json")) return send(415, { error: "JSON required" });
    const chunks = [];
    let length = 0;
    try {
      for await (const chunk of request) {
        length += chunk.length;
        if (length > 1048576) return send(413, { error: "Request too large" });
        chunks.push(chunk);
      }
      const bytes = Buffer.concat(chunks);
      try {
        await authenticate(request, bytes, id);
      } catch {
        return send(401, { error: "Invalid Hub identity" });
      }
      const input = JSON.parse(bytes.toString("utf8"));
      if (input.hubApi !== 0 || !input.document || typeof input.document !== "object" || Array.isArray(input.document)) return send(400, { error: "Invalid Hub data" });
      send(200, await project2(input, url.searchParams, decodeURIComponent(match[1])));
    } catch {
      send(400, { error: "Invalid projection input" });
    }
  });
  server.listen(Number(process.env.PORT ?? 8081), process.env.HOST ?? "127.0.0.1");
  return server;
}

// project.js
var technology = /* @__PURE__ */ new Set(["database", "network", "host", "machine", "storage", "webclient"]);
var layer = (node) => node["node-type"] === "actor" ? "business" : technology.has(node["node-type"]) ? "technology" : "application";
var tag = (node) => node["node-type"] === "actor" ? "Business Actor" : node["node-type"] === "data-asset" ? "Data Object" : node["node-type"] === "network" ? "Communication Network" : layer(node) === "technology" ? "System Software" : "Application Component";
function project(input, params) {
  const view = params.get("view") ?? "layered";
  if (!["layered", "application"].includes(view)) throw new Error("Invalid view");
  const source = input.document.nodes ?? [], relationships = input.document.relationships ?? [];
  const shown = source.filter((n) => view !== "application" || layer(n) === "application");
  const ids = new Set(shown.map((n) => n["unique-id"]));
  const kind = (id) => shown.find((n) => n["unique-id"] === id)?.["node-type"];
  const composed = relationships.map((r) => r["relationship-type"]?.["composed-of"]).filter((r) => r && ids.has(r.container));
  const containers = new Set(view === "application" ? composed.map((r) => r.container) : []);
  const parent = /* @__PURE__ */ new Map();
  for (const r of composed) for (const child of r.nodes) {
    if (!ids.has(child) || child === r.container || parent.has(child)) continue;
    let ancestor = r.container, cyclic = false;
    for (let i = 0; ancestor && i <= shown.length; i++, ancestor = parent.get(ancestor)) if (ancestor === child) {
      cyclic = true;
      break;
    }
    if (!cyclic) parent.set(child, r.container);
  }
  const groups = view === "layered" ? ["business", "application", "technology"].map((id) => ({ id: `layer:${id}`, label: `${id[0].toUpperCase()}${id.slice(1)}`, tags: [`${id[0].toUpperCase()}${id.slice(1)} Layer`] })) : shown.filter((n) => containers.has(n["unique-id"])).map((n) => ({ id: n["unique-id"], label: n.name ?? n["unique-id"], tags: ["Application Component"], calm: [n["unique-id"]], ...parent.has(n["unique-id"]) ? { parent: parent.get(n["unique-id"]) } : {} }));
  const nodes = shown.filter((n) => !containers.has(n["unique-id"])).map((n) => ({ id: n["unique-id"], label: (n.name ?? n["unique-id"]).slice(0, 200), description: (n.description ?? "").slice(0, 500), metadata: n["node-type"], tags: [layer(n)[0].toUpperCase() + layer(n).slice(1), tag(n)], calm: [n["unique-id"]], ...view === "layered" ? { group: `layer:${layer(n)}` } : parent.has(n["unique-id"]) ? { group: parent.get(n["unique-id"]) } : {} }));
  const edges = [];
  const add = (from, to, r, type) => edges.push({ id: `${r["unique-id"]}:${edges.length}`, source: from, target: to, label: (r.description ?? "").slice(0, 500), tags: [type], calm: [r["unique-id"]] });
  const serve2 = (caller, provider, r) => kind(provider) === "data-asset" ? add(caller, provider, r, "Access") : kind(caller) === "data-asset" ? add(provider, caller, r, "Access") : add(provider, caller, r, "Serving");
  for (const r of relationships) {
    const type = r["relationship-type"] ?? {};
    if (type.connects) {
      const caller = type.connects.source.node, provider = type.connects.destination.node;
      if (ids.has(caller) && ids.has(provider)) serve2(caller, provider, r);
    } else if (type.interacts) {
      for (const id of type.interacts.nodes) if (ids.has(type.interacts.actor) && ids.has(id)) serve2(type.interacts.actor, id, r);
    } else if (view === "layered" && (type["composed-of"] || type["deployed-in"])) {
      const { container, nodes: children } = type["composed-of"] ?? type["deployed-in"];
      for (const id of children) if (ids.has(container) && ids.has(id)) add(container, id, r, type["composed-of"] ? "Composition" : "Assignment");
    }
  }
  return { hubApi: 0, kind: "graph", title: view === "application" ? "Application cooperation" : "Architecture layers", layout: { algorithm: "layered", direction: "down" }, graph: { groups, nodes, edges }, controls: [{ type: "segmented", param: "view", value: view, items: [{ value: "layered", label: "Layered" }, { value: "application", label: "Application" }] }] };
}

// main.js
serve("ea-layers", project);
