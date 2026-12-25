import {run} from './harness.mjs';
import {seed, providers, create, get, headers, numeric, named, namedWrite, versions, metadata, registry, chatProposal,
    provider, other, conversation, namespace, ext, release, snap, choice, proposal, post, apply, applied, provenance, doc} from './fixtures.mjs';

const invalid = {...doc('invalid'), nodes: 'not an array'};
const oversized = doc('x'.repeat(23000));
const hostileId = 'https://untrusted.invalid/misleading';

async function reviewed(http, check, mapped, legacy) {
    const prior = await headers(http);
    const missing = choice('989989', snap(3), mapped.header, doc('missing'));
    check('review.missing-number', (await post(http, 'save', missing)).status, 404);
    for (const {id, name, header, document} of [legacy, mapped]) {
        const body = choice(id, snap(4), header, {...doc(name), $id: hostileId});
        const save = (extra, actor) => post(http, 'save', {...body, ...extra}, actor);
        check(name + '.reader-denied', (await save({}, 'reader')).status, 403);
        check(name + '.schema', (await save({document: invalid})).status, 422);
        check(name + '.immutable', (await save({version: '1-0-0', title: 'Not allowed'})).status, 409);
        check(name + '.shadow', (await save({version: snap(0)})).status, 409);
        check(name + '.no-write', await versions(http, id), [release]);
        const saved = await save({});
        check(name + '.new', saved.status, 201);
        const path = header.customId ? named(name, snap(4)) : numeric(id, snap(4));
        check(name + '.location', new URL(saved.location, 'http://local.invalid').pathname, path);
        check(name + '.stripped', await get(http, numeric(id, snap(4))), doc(name));
        if (header.customId) {
            check('review.regenerated', (await get(http, path)).$id, 'https://hub.example.test' + path);
            const meta = await metadata(http, name, snap(4));
            check('review.unchanged-target', [meta.createdBy, meta.proposal], ['alice', {extension: provider, targetChanged: false}]);
        }
        const replacement = doc(name + ' second');
        check(name + '.overwrite', (await save({document: replacement, proposedTarget: missing.proposedTarget}, 'blair')).status, 200);
        check(name + '.preserved', await get(http, numeric(id, release)), document);
        check(name + '.replacement', await get(http, numeric(id, snap(4))), replacement);
        check(name + '.versions', await versions(http, id), [release, snap(4)]);
        check(name + '.no-duplicate', await headers(http), prior);
    }
    const meta = await metadata(http, mapped.name, snap(4));
    check('review.retargeted', [meta.createdBy, meta.updatedBy, meta.proposal],
        ['alice', 'blair', {extension: provider, targetChanged: true}]);
    for (const {id, name, header} of [legacy, mapped]) {
        const publish = choice(id, '1-4-0', header, doc('approved'));
        check(name + '.explicit-publish', (await post(http, 'save', publish)).status, 201);
        check(name + '.retired', await versions(http, id), [release, '1.4.0']);
        check(name + '.published-immutable', (await post(http, 'save', {...publish, document: doc('overwrite')})).status, 409);
        check(name + '.published', await get(http, numeric(id, '1.4.0')), doc('approved'));
    }
}

async function refuse(http, check, item) {
    const {id, name, document} = item;
    const p = proposal(name, release, doc('new'));
    const cases = [
        ['reader', 403, p, {user: 'reader'}], ['outsider', 403, p, {user: 'outsider'}],
        ['anonymous', 401, p, {user: null}], ['other', 403, p, {id: other}], ['unknown', 404, p, {id: 'absent'}],
        ['bad-document', 422, {...p, document: invalid}], ['large', 413, {...p, document: oversized}],
        ['missing-version', 409, proposal(id, '8.6.4', p.document)], ['missing-base', 409, proposal(id, undefined, p.document)],
        ['missing-target', 409, {...p, target: undefined}], ['unknown-id', 404, proposal('957572', release, p.document)],
        ['namespace-only', 409, {...p, target: {namespace}}], ['no-id', 400, proposal(undefined, release, p.document)],
        ['bad-id', 400, proposal('01', release, p.document)], ['bad-version', 400, proposal(id, '100', p.document)],
        ['long-chat', 400, p, {chat: 'a'.repeat(65)}], ['empty-chat', 400, p, {chat: ''}],
        ['release-undo', 409, p, {undo: true}], ['bad-chat', 400, p, {chat: 'not a conversation'}],
        ['bad-undo', 400, p, {undo: 'true'}], ['bad-type', 400, {...p, resourceType: 'patterns'}]
    ];
    const prior = await headers(http);
    for (const [label, status, body, options] of cases) {
        const response = await apply(http, body, options);
        check('refused.' + label, response.status, status);
        if (status === 422) {
            const {valid, errors, moreErrors} = response.data;
            check('refused.validation-details', valid === false && Number.isInteger(moreErrors) && errors.length > 0 &&
                errors.every(e => typeof e.location === 'string' && typeof e.error === 'string' && e.error.length > 0));
        } else if (status !== 401) {
            check('reason.' + label, typeof response.data?.error === 'string' && !!response.data.error.trim());
        }
    }
    check('refused.explicit-version', (await post(http, 'apply', {proposal: p, conversation, version: '2.0.0'})).status, 400);
    check('refused.read-protected', (await http(named(name, release) + '/metadata', 'outsider')).status, 403);
    check('refused.versions', await versions(http, id), [release]);
    check('refused.content', await get(http, numeric(id, release)), document);
    check('refused.no-architecture', await headers(http), prior);
}

async function lifecycle(http, check, calls, {id, name, document}) {
    const before = await headers(http);
    const first = doc('first'), second = doc('second');
    const initial = await apply(http, proposal(name, release, {...first, $id: hostileId}));
    check('own.fresh', initial, applied(snap(1), release, document));
    check('own.saved', await get(http, numeric(id, snap(1))), first);
    const origin = await metadata(http, name, snap(1));
    check('own.stamp', [origin.createdBy, origin.updatedBy, origin.proposal], ['alice', 'alice', provenance()]);
    await chatProposal(http, check, calls, 'follow', id, snap(1), first);
    const change = await apply(http, proposal(id, snap(1), second));
    check('own.replace', change, applied(snap(1), snap(1), first));
    check('own.changed', await get(http, numeric(id, snap(1))), second);
    const undo = proposal(id, snap(1), change.data.before);
    check('own.reader-undo', (await apply(http, undo, {undo: true, user: 'reader'})).status, 403);
    check('own.foreign-undo', (await apply(http, undo, {undo: true, chat: 'river-32'})).status, 409);
    check('own.refusals-intact', await get(http, numeric(id, snap(1))), second);
    check('own.undo', await apply(http, undo, {undo: true}), applied(snap(1), snap(1), second));
    check('own.restored', await get(http, numeric(id, snap(1))), first);
    const restored = await metadata(http, name, snap(1));
    check('own.unchanged-creator', [restored.createdBy, restored.creationDateTime, restored.proposal],
        ['alice', origin.creationDateTime, provenance()]);
    check('own.same-slot', await versions(http, id), [release, snap(1), '1.4.0']);
    const fork = await apply(http, proposal(id, snap(1), doc('another')), {chat: 'river-32'});
    check('own.foreign-fork', fork, applied(snap(2), snap(1), first));
    check('own.fork-stamp', (await metadata(http, name, snap(2))).proposal, provenance('river-32'));
    check('own.older-base', await apply(http, proposal(name, release, doc('from release'))), applied(snap(3), release, document));
    check('own.base-not-latest', await get(http, numeric(id, snap(1))), first);
    check('own.header', await headers(http), before);
    check('own.release', await get(http, numeric(id, release)), document);
    check('own.later-release', await get(http, numeric(id, '1.4.0')), doc('approved'));
}

async function occupied(http, check, {id, name, document}) {
    const prior = {...document, nodes: doc('occupied').nodes};
    check('occupied.release', (await namedWrite(http, name, '1.1.0', prior, 'blair')).status, 201);
    check('occupied.snapshot', (await namedWrite(http, name, snap(2), prior, 'blair')).status, 201);
    check('occupied.skip-both', await apply(http, proposal(id, '1-0-0', doc('fresh'))), applied(snap(3), release, document));
    check('occupied.list', await versions(http, id), [release, '1.1.0', snap(2), snap(3)]);
    check('occupied.saved', await get(http, numeric(id, snap(3))), doc('fresh'));
    for (const v of ['1.1.0', snap(2)]) {
        check('occupied.kept-' + v, await get(http, numeric(id, v)), prior);
        check('occupied.writer-' + v, (await metadata(http, name, v)).createdBy, 'blair');
    }
    check('occupied.patch-base', (await namedWrite(http, name, '2.9.7', prior, 'blair')).status, 201);
    check('occupied.next-minor', await apply(http, proposal(id, '2.9.7', doc('patch'))), applied('2.10.0-SNAPSHOT', '2.9.7', prior));
    check('occupied.patch-intact', await get(http, numeric(id, '2.9.7')), prior);
}

async function obsolete(http, check, name, data, expected) {
    const {id, document} = await create(http, check, name, {unnamed: true, data});
    const change = await apply(http, proposal(id, release, doc('repair')));
    check(name + '.before', change, applied(snap(1), release, document));
    const restore = proposal(id, snap(1), change.data.before);
    check(name + '.new-refused', (await apply(http, restore)).status, expected);
    check(name + '.new-unchanged', await get(http, numeric(id, snap(1))), doc('repair'));
    check(name + '.restore', await apply(http, restore, {undo: true}), applied(snap(1), snap(1), doc('repair')));
    check(name + '.restored', await get(http, numeric(id, snap(1))), document);
    check(name + '.same-slot', await versions(http, id), [release, snap(1)]);
}

async function interfere(http, check, item, viaReview) {
    const {name, id, header, document} = item;
    const first = await apply(http, proposal(id, release, doc('owned')));
    check(name + '.first', first, applied(snap(1), release, document));
    const changed = {...document, nodes: doc('intervening writer').nodes};
    const writer = viaReview ? await post(http, 'save', choice(id, snap(1), header, changed), 'blair')
        : await namedWrite(http, name, snap(1), changed, 'blair');
    check(name + '.other-write', writer.status, 200);
    const prior = await metadata(http, name, snap(1));
    check(name + '.other-stamp', [prior.createdBy, prior.updatedBy, prior.proposal ?? null],
        ['alice', 'blair', viaReview ? {extension: provider, targetChanged: false} : null]);
    const stale = proposal(id, snap(1), first.data.before);
    check(name + '.stale-undo', (await apply(http, stale, {undo: true})).status, 409);
    check(name + '.stale-no-write', await get(http, numeric(id, snap(1))), changed);
    check(name + '.stale-no-create', await versions(http, id), [release, snap(1)]);
    check(name + '.new-proposal', await apply(http, proposal(name, snap(1), doc('next'))), applied(snap(2), snap(1), changed));
    check(name + '.intervention-intact', await get(http, numeric(id, snap(1))), changed);
    check(name + '.metadata-intact', await metadata(http, name, snap(1)), prior);
    check(name + '.new-content', await get(http, numeric(id, snap(2))), doc('next'));
    check(name + '.release', await get(http, numeric(id, release)), document);
}

async function race(http, check, raw, {id, name, document}) {
    const racers = ['alice', 'blair'];
    const start = raw.length;
    const replies = await Promise.all(racers.map(user => apply(http, proposal(id, release, doc(user)), {user, chat: user})));
    const requests = raw.slice(start);
    check('race.concurrent-clients', Math.max(...requests.map(r => r.started)) < Math.min(...requests.map(r => r.finished)));
    check('race.slots', replies.map(r => r.data.version).sort(), [snap(1), snap(2)]);
    for (const [i, user] of racers.entries()) {
        const v = replies[i].data.version;
        check('race.' + user + '.reply', replies[i], applied(v, release, document));
        check('race.' + user + '.body', await get(http, numeric(id, v)), doc(user));
        const meta = await metadata(http, name, v);
        check('race.' + user + '.owner', [meta.createdBy, meta.proposal], [user, provenance(user)]);
    }
    check('race.no-extra', await versions(http, id), [release, snap(1), snap(2)]);
    check('race.release', await get(http, numeric(id, release)), document);
}

function audit(check, logs, mapped, legacy) {
    const lines = logs.flatMap(l => l.lines);
    const events = lines.filter(l => l.includes('AUDIT actor=')).map(l =>
        Object.fromEntries(Array.from(l.matchAll(/(\w+)=\[([^\]]*)\]/g), m => [m[1], m[2]])));
    function count(label, actor, action, entityId, version, outcome, expected = 1) {
        const wanted = {actor, action, entityId, namespace, entityType: 'ARCHITECTURE', outcome};
        if (version) wanted.version = version;
        const matches = events.filter(e => Object.keys(wanted).every(k => e[k] === wanted[k]));
        check('audit.' + label, matches.length, expected);
    }
    count('review-number-denied', 'reader', 'CREATE', legacy.id, snap(4), 'DENIED');
    count('review-number-saved', 'alice', 'CREATE', legacy.id, snap(4), 'SUCCESS');
    count('review-mapped-saved', 'alice', 'CREATE', mapped.id, snap(4), 'SUCCESS');
    count('apply-denied', 'reader', 'CREATE', 'barrier', null, 'DENIED');
    count('apply-created', 'alice', 'CREATE', 'channel', snap(1), 'SUCCESS');
    count('reuse-and-undo', 'alice', 'UPDATE', mapped.id, snap(1), 'SUCCESS', 2);
    check('audit.no-store-warning', !lines.some(l => l.includes('Failed to persist audit')));
    check('audit.no-text', !lines.some(l => l.includes('Fixture request') || l.includes('Independent fixture')));
}

await run('private-storage', async f => {
    const {boot, check, attempt, raw, logs} = f;
    await seed(f);
    let mapped, legacy, guarded, switcher, beforeSwitch;
    await boot({}, async http => {
        mapped = await create(http, check, 'channel');
        legacy = await create(http, check, 'lock', {unnamed: true});
        guarded = await create(http, check, 'barrier');
        switcher = await create(http, check, 'jetty');
        check('bare.denied', (await http(numeric(mapped.id, release), 'outsider')).status, 403);
        check('bare.no-chat', (await get(http, ext)).chat ?? null, null);
    });
    const test = proposal(guarded.name, release, doc('forbidden'));
    await providers(raw, async (config, calls) => {
        await attempt('policy', async () => {
            check('policy.bad-value', await boot(config(provider, [], {'calm.extensions."quartz".apply-proposals': 'release'})));
            await boot(config(null, [provider]), async http => {
                await registry(http, check, 'unselected', null, false);
                check('unselected.block', (await apply(http, test)).status, 403);
            });
            await boot(config(provider, [other]), async http => {
                await registry(http, check, 'unrelated', provider, false);
                for (const id of [provider, other]) check('unrelated.' + id, (await apply(http, test, {id})).status, 403);
                check('unrelated.unchanged', await versions(http, guarded.id), [release]);
            });
        });
        await boot(config(provider, [provider, other]), async http => {
            await registry(http, check, 'chosen', provider, true);
            await attempt('review', () => reviewed(http, check, mapped, legacy));
            await attempt('refused', () => refuse(http, check, guarded));
            await attempt('own', () => lifecycle(http, check, calls, mapped));
            await attempt('occupied', async () => occupied(http, check, await create(http, check, 'shoal')));
            await attempt('obsolete', () => obsolete(http, check, 'historical', invalid, 422));
            await attempt('size', () => obsolete(http, check, 'oversized', oversized, 413));
            for (const name of ['manual', 'reviewed']) {
                await attempt(name, async () => interfere(http, check, await create(http, check, name), name === 'reviewed'));
            }
            await attempt('race', async () => race(http, check, raw, await create(http, check, 'race')));
            await attempt('durability', async () => {
                const change = await apply(http, proposal(switcher.id, release, doc('persisted')));
                check('durability.applied', change, applied(snap(1), release, switcher.document));
                beforeSwitch = await metadata(http, switcher.name, snap(1));
                check('durability.owner', beforeSwitch.proposal, provenance());
            });
        });
        const next = proposal(switcher.id, snap(1), doc('second extension'));
        await attempt('switch', () => boot(config(other, [provider, other]), async http => {
            await registry(http, check, 'switch', other, true);
            await chatProposal(http, check, calls, 'switch', switcher.id, snap(1), doc('persisted'), other);
            check('switch.old-disabled', (await apply(http, next)).status, 403);
            check('switch.wrong-owner', (await apply(http, next, {id: other, undo: true})).status, 409);
            check('switch.fork', await apply(http, next, {id: other}), applied(snap(2), snap(1), doc('persisted')));
            check('switch.owner', (await metadata(http, switcher.name, snap(2))).proposal, provenance(conversation, other));
        }));
        const save = choice(switcher.id, snap(3), switcher.header, doc('reviewed after rollback'));
        await attempt('readonly', () => boot(config(provider, [provider], {'calm.readonly': true}), async http => {
            await registry(http, check, 'readonly', provider, false);
            const response = await post(http, 'check', next, 'reader');
            check('readonly.validation', [response.status, response.data.valid], [200, true]);
            check('readonly.save', (await post(http, 'save', save)).status, 405);
            check('readonly.apply', (await apply(http, next)).status, 405);
            check('readonly.undo', (await apply(http, next, {undo: true})).status, 405);
            check('readonly.unchanged', await versions(http, switcher.id), [release, snap(1), snap(2)]);
        }));
        await attempt('rollback', () => boot(config(provider), async http => {
            await registry(http, check, 'rollback', provider, false);
            check('rollback.block', (await apply(http, next)).status, 403);
            check('rollback.block-undo', (await apply(http, next, {undo: true})).status, 403);
            check('rollback.metadata', await metadata(http, switcher.name, snap(1)), beforeSwitch);
            check('rollback.release', await get(http, numeric(switcher.id, release)), switcher.document);
            check('rollback.first', await get(http, numeric(switcher.id, snap(1))), doc('persisted'));
            check('rollback.second', await get(http, numeric(switcher.id, snap(2))), next.document);
            check('rollback.unchanged', await versions(http, switcher.id), [release, snap(1), snap(2)]);
            check('rollback.explicit-save', (await post(http, 'save', save)).status, 201);
            check('rollback.saved', await get(http, numeric(switcher.id, snap(3))), save.document);
            check('rollback.review-stamp', (await metadata(http, switcher.name, snap(3))).proposal,
                {extension: provider, targetChanged: false});
        }));
        check('providers.only-chat', calls.map(c => [c.id, c.path]), [[provider, '/chat'], [other, '/chat']]);
        audit(check, logs, mapped, legacy);
    });
});
