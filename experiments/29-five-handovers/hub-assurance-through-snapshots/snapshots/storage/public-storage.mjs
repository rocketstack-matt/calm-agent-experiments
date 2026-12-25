import {run} from './harness.mjs';
import {seed, providers, create, get, headers, numeric, versions, metadata, registry, chatProposal, provider,
    release, snap, choice, post, apply, applied, provenance, doc} from './fixtures.mjs';

await run('public-storage', async f => {
    const {boot, check} = f;
    await seed(f);
    await providers(f.raw, async (config, calls) => {
        let mapped, legacy, prior;
        await boot(config(provider), async http => {
            await registry(http, check, 'review', provider, false);
            mapped = await create(http, check, 'harbour');
            legacy = await create(http, check, 'ferry', {unnamed: true});
            prior = await headers(http);
            const p = await chatProposal(http, check, calls, 'review', mapped.id, release, mapped.document);
            check('review.check', (await post(http, 'check', p, 'reader')).data.valid);
            check('review.apply-disabled', (await apply(http, p)).status, 403);
            check('review.no-save', await versions(http, mapped.id), [release]);
            for (const {name, id, header, document} of [mapped, legacy]) {
                const updated = doc('Reviewed ' + name);
                const body = choice(id, snap(2), header, updated);
                check(name + '.save-by-number', (await post(http, 'save', body)).status, 201);
                check(name + '.same-identity', await headers(http), prior);
                check(name + '.versions', await versions(http, id), [release, snap(2)]);
                check(name + '.prior', await get(http, numeric(id, release)), document);
                check(name + '.content', await get(http, numeric(id, snap(2))), updated);
            }
            const review = await metadata(http, mapped.name, snap(2));
            check('review.metadata', [review.createdBy, review.proposal], ['alice', {extension: provider, targetChanged: false}]);
            check('review.local-only', calls.length, 1);
        });
        await boot(config(provider, [provider]), async http => {
            await registry(http, check, 'enabled', provider, true);
            const p = await chatProposal(http, check, calls, 'enabled', mapped.id, release, mapped.document);
            check('enabled.not-server-triggered', await versions(http, mapped.id), [release, snap(2)]);
            check('enabled.reader', (await apply(http, p, {user: 'reader'})).status, 403);
            check('enabled.first', await apply(http, p), applied(snap(1), release, mapped.document));
            const meta = await metadata(http, mapped.name, snap(1));
            check('enabled.metadata', [meta.createdBy, meta.proposal], ['alice', provenance()]);
            check('enabled.same-identity', await headers(http), prior);
            check('enabled.snapshot', await get(http, numeric(mapped.id, snap(1))), p.document);
            check('enabled.release', await get(http, numeric(mapped.id, release)), mapped.document);
            check('enabled.local-only', calls.length, 2);
        });
    });
});
