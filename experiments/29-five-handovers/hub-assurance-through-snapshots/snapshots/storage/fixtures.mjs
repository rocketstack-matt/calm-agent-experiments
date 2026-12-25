import {serve} from './harness.mjs';

export const namespace = 'estuary', ext = '/api/calm/extensions', ns = '/api/calm/namespaces';
export const catalogue = `${ns}/${namespace}/architectures`;
export const named = (name, version) => `/calm/namespaces/${namespace}/architectures/${name}/versions/${version}`;
export const numeric = (id, version) => `${catalogue}/${id}/versions/${version}`;
export const release = '1.0.0', snap = minor => `1.${minor}.0-SNAPSHOT`;
export const provider = 'quartz', other = 'basalt', conversation = 'river-31';
export const doc = name => ({
    $schema: 'https://calm.finos.org/release/1.2/meta/calm.json',
    nodes: [{'unique-id': 'svc', 'node-type': 'service', name, description: 'Independent fixture'}],
    relationships: []
});
export const proposal = (id, baseVersion, document) => ({
    label: 'Change service', resourceType: 'architectures', target: {namespace, id, baseVersion}, document
});
export const choice = (id, version, header, document) => ({
    namespace, name: id, version, title: header.name, description: header.description,
    document, proposedTarget: {namespace, id, baseVersion: release}
});
export const post = (http, action, body, user = 'alice', id = provider) =>
    http(`${ext}/${id}/proposals/${action}`, user, 'POST', body);
export async function apply(http, p, {chat = conversation, undo = false, user, id} = {}) {
    const body = {conversation: chat, proposal: undo === true ? {...p, label: 'Undo'} : p, ...(undo ? {undo} : {})};
    const {status, data} = await post(http, 'apply', body, user, id);
    return {status, data};
}
export const applied = (version, base, before) => ({status: 200, data: {version, base, before}});
export const provenance = (chat = conversation, extension = provider) =>
    ({extension, targetChanged: false, applied: true, conversation: chat});

export async function get(http, path, user = 'reader') {
    const reply = await http(path, user);
    if (reply.status !== 200) throw Error(`GET ${path}: ${reply.status}`);
    return reply.data;
}
export const metadata = async (http, name, version) => (await get(http, named(name, version) + '/metadata')).calm;
export const versions = async (http, id) => (await get(http, `${catalogue}/${id}/versions`)).values.sort();
export async function headers(http) {
    const data = await get(http, catalogue);
    return data.values.map(({id, name, description, customId}) => ({id: String(id), name, description, customId: customId ?? null}))
        .sort((a, b) => a.id.localeCompare(b.id));
}
export const namedWrite = (http, name, version, document, user) => http(named(name, version), user, 'POST', {
    ...document, $id: 'https://hub.example.test' + named(name, version)
});

export async function seed({boot, check}) {
    await boot({props: {'calm.auth.enabled': false}}, async http => {
        check('setup.namespace', (await http(ns, 'setup', 'POST', {name: namespace, description: 'Local only'})).status, 201);
        const path = `${ns}/${namespace}/user-access`;
        for (const grant of await get(http, path, 'setup')) {
            if (grant.username === '*') await http(path + '/' + grant.userAccessId, 'setup', 'DELETE');
        }
        for (const [username, permission] of [['alice', 'write'], ['blair', 'write'], ['reader', 'read']]) {
            check('setup.grant.' + username, (await http(path, 'setup', 'POST', {username, permission})).status, 201);
        }
    });
}

export async function create(http, check, name, {unnamed = false, data = doc(name + ' prior')} = {}) {
    const title = 'Preserve ' + name, description = 'Description of ' + name;
    const document = unnamed ? data : {...data, title, description};
    const response = unnamed ? await http(catalogue, 'blair', 'POST', {name: title, description, architectureJson: JSON.stringify(data)})
        : await namedWrite(http, name, release, document, 'blair');
    check('seed.' + name + '.created', response.status, 201);
    const header = (await headers(http)).find(h => h.name === title);
    if (!header) throw Error('Missing fixture: ' + name);
    const {id} = header;
    check('seed.' + name + '.header', header, {id, name: title, description, customId: unnamed ? null : name});
    check('seed.' + name + '.stored', await get(http, numeric(id, release)), document);
    return {id, name, header, document};
}

export async function providers(raw, use) {
    const calls = [], hosts = [], manifests = {}, props = {};
    try {
        for (const id of [provider, other]) {
            const host = await serve((req, res, body) => {
                const call = {kind: 'provider', id, path: req.url, body};
                calls.push(call);
                raw.push(call);
                if (req.url !== '/chat' || req.method !== 'POST') return res.writeHead(404).end();
                const {resourceId, version} = body.context;
                const p = proposal(resourceId, version, doc(id + ' proposal'));
                res.writeHead(200, {'Content-Type': 'text/event-stream'});
                res.end(`event: proposal\ndata: ${JSON.stringify(p)}\n\nevent: done\ndata: {}\n\n`);
            });
            hosts.push(host);
            manifests[id] = {id, name: 'Fake ' + id, version: '1.0.0', hubApi: 0,
                routes: [{id: 'chat', method: 'POST', path: '/chat', scope: 'authenticated', readOnly: true}],
                contributes: {chat: [{id: 'assistant', title: 'Ask ' + id, route: 'chat'}]}};
            props[`calm.extensions."${id}".backend-url`] = host.url;
            props[`calm.extensions."${id}".allow-http`] = true;
            props[`calm.extensions."${id}".max-response-bytes`] = 4096;
        }
        function config(selected, enabled = [], extra = {}) {
            const settings = {...props, ...extra};
            if (selected) settings['calm.extensions.chat-provider'] = selected + '/assistant';
            for (const id of enabled) settings[`calm.extensions."${id}".apply-proposals`] = 'snapshot';
            return {manifests, props: settings};
        }
        await use(config, calls);
    } finally { for (const host of hosts) host.close(); }
}

export async function registry(http, check, label, selected, optIn) {
    const {chat, values} = await get(http, ext);
    check(label + '.registry', [chat?.extension ?? null, chat?.contribution ?? null, chat?.applyProposals ?? null],
        [selected ?? null, selected ? 'assistant' : null, optIn ? 'snapshot' : null]);
    check(label + '.installed', [provider, other].every(id => values.some(e => e.id === id)));
}

export async function chatProposal(http, check, calls, label, id, version, current, source = provider) {
    const n = calls.length;
    const response = await http(`${ext}/${source}/chat/assistant`, 'alice', 'POST', {
        conversationId: conversation, messageId: label, messages: [{role: 'user', content: 'Fixture request'}],
        context: {namespace, resourceId: id, resourceType: 'architectures', version}
    }, 'text/event-stream');
    check(label + '.stream', [response.status, /event: *done/.test(response.data)], [200, true]);
    check(label + '.recipient', calls.slice(n).map(c => [c.id, c.body.context?.document]), [[source, current]]);
    const event = String(response.data).match(/event: *proposal\r?\ndata: *(.*)/);
    const received = event && JSON.parse(event[1]);
    check(label + '.proposal', received, proposal(id, version, doc(source + ' proposal')));
    return received;
}
