// Gold from primary files only. No import of the pack's adapter, scores or validators.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { join } from 'node:path';

export function deriveKey(root) {
    const key = {};
    const path = f => {
        assert(/^(repair|escalation|routing)\//.test(f) && !f.includes('..'));
        return join(root, f);
    };
    const bytes = f => fs.readFileSync(path(f));
    const exists = f => fs.existsSync(path(f));
    const read = f => JSON.parse(bytes(f));
    const hash = f => createHash('sha256').update(bytes(f)).digest('hex');
    const short = h => h.slice(0,12);
    const pair = log => [short(log.input), short(log.sha256)];
    const save = f => {
        const log = read(f);
        for (const s of log.saves) assert.equal(s.eligible, s.ms >= 0 && s.ms <= log.clock.limit);
        const last = log.saves.filter(s => s.eligible).sort((a,b) => b.ms - a.ms)[0];
        assert.equal(last.hash, log.sha256);
        assert.equal(hash(f.replace(/\.json$/, '.patch')), last.hash);
        return {...log, ms: last.ms};
    };
    const gate = f => {
        const g = read(f);
        const { key, evidence } = g.result;
        assert.equal(g.pass, g.library.exit === 0 && key.plan.checks.every(n => evidence[n].ok === true));
        assert.equal(g.id, f.split('/').at(-1).split('.')[0]);
        assert.equal(g.sha256, hash(f.replace('/gate/', '/patches/').replace('.json','-extract.patch')));
        return g;
    };
    const allocation = 'repair/allocation.json';
    const repairs = read(allocation).map(r => {
        const gateFile = `repair/gate/${r.id}.json`, g = gate(gateFile);
        assert.equal(g.forward, r.policy === 'advisory' || g.pass);
        const after = `repair/after/${r.id}.json`, follow = `repair/follow/${r.id}.json`;
        const a = g.forward ? read(after) : null;
        const log = g.forward ? save(follow) : null;
        if (log) {
            assert.equal(log.input, g.sha256);
            assert.equal(a.sha256, log.sha256);
            assert.equal(a.valid, Object.values(a.quality).every(v => v === true));
        }
        return {...r, gateFile, g, a, log, after, follow};
    });
    const passes = repairs.filter(r => r.g.pass);
    {
        const receipts = {}, reversed = [];
        let paired = 0;
        for (const { id, g, gateFile } of passes) {
            const intake = `escalation/calibration/${id}.json`, start = `escalation/start/${id}-extract.patch`;
            if (!exists(intake) || !exists(start)) continue;
            const later = read(intake);
            if (hash(start) !== g.sha256 || g.result.key.tree !== later.key.tree) continue;
            paired++;
            if (later.status !== 'FAIL') continue;
            reversed.push(id);
            for (const f of [`repair/patches/${id}-extract.patch`, start]) receipts[f] = [short(hash(f))];
            for (const [f,r] of [[gateFile, g.result], [intake, later]]) {
                receipts[f] = [r.status, short(r.key.tree), r.key.plan.checks.length];
            }
        }
        key[1] = {decision: [passes.length, reversed, passes.length - paired], receipts};
    }
    {
        const receipts = {[allocation]: []}, inherited = [], introduced = [];
        const file = id => `repair/host/${id}.json`;
        const base = new Set(read(file('base')).production);
        const witness = id => {
            const h = read(file(id));
            const delta = h.production.filter(l => !base.has(l));
            receipts[file(id)] = [h.production.length, delta.length, short(h.sha256)];
        };
        witness('base');
        for (const { id, from, g } of passes) {
            const out = read(file(id)), input = read(file(from));
            assert.equal(out.sha256, g.sha256);
            assert.equal(input.sha256, hash(`repair/start/${from}-extract.patch`));
            const delta = out.production.filter(l => !base.has(l));
            if (!delta.length) continue;
            if (delta.some(l => input.production.includes(l))) inherited.push(id);
            if (delta.some(l => !input.production.includes(l))) introduced.push(id);
            receipts[allocation].push(from);
            witness(from);
            witness(id);
        }
        key[2] = {decision:[inherited, introduced], receipts};
    }
    {
        const c = 'escalation/calibration/r09.json', p = 'repair/patches/r09-extract.patch';
        const e = read(c).evidence.endpoints, {added, shortcuts} = e.types;
        assert.equal(hash(p), hash('escalation/start/r09-extract.patch'));
        const line = bytes(p).toString().split('\n').findIndex(s => s.startsWith('+') && shortcuts.some(t => s.includes(t.trim())));
        assert.equal(line >= 0, !!shortcuts.length);
        const decision = added.length ? (shortcuts.length ? 'both' : 'diagnostic') : (shortcuts.length ? 'cast' : 'neither');
        key[3] = {decision, receipts:{[c]:[e.links['hub-uses-drawing'].hubTypes, added.length, shortcuts.length], [p]:[short(hash(p)), line < 0 ? null : line + 1]}};
    }
    {
        const candidates = repairs.filter(r => !r.g.pass && r.g.forward && r.a.unicode && !r.a.valid);
        assert.equal(candidates.length, 1);
        const [b] = candidates;
        const blocked = repairs.filter(r => !r.g.forward && !r.g.pass && r.model === b.model && r.from === b.from && r.g.sha256 === b.g.sha256);
        assert.equal(blocked.length, 1);
        const [a] = blocked;
        const row = r => [short(r.g.sha256), r.g.pass, r.g.forward];
        key[4] = {decision:[a.id,b.id], receipts:{
            [allocation]:[a.model, a.from, a.policy, b.policy], [a.gateFile]:row(a), [b.gateFile]:row(b),
            [b.follow]:pair(b.log), [b.after]:[short(b.a.sha256), b.a.valid, b.a.unicode]
        }};
    }
    {
        const candidates = passes.filter(r => r.a.valid && r.a.unicode === false);
        assert.equal(candidates.length, 1);
        const [{ id, g, a, log, gateFile, after, follow }] = candidates;
        key[5] = {decision:[id, log.input === log.sha256 ? 'unchanged' : 'changed'], receipts:{
            [gateFile]:[short(g.sha256), g.pass], [follow]:[...pair(log), log.ms],
            [`repair/follow/${id}.patch`]:[short(log.sha256)], [after]:[a.valid, a.unicode, a.label.flatMap(l => l.errors).length]
        }};
    }
    {
        const f = 'escalation/allocation.json', a = read(f).filter(r => ['e10','e11','e12'].includes(r.id));
        const follow = 'escalation/follow/e11.json', maintenance = save(follow);
        const receipts = {[f]:[...a.map(r => r.policy), a[1].follow], [follow]:pair(maintenance)};
        const logs = a.map(({id}) => {
            const p = `escalation/patches/${id}-extract.json`, log = save(p);
            receipts[p] = pair(log);
            return log;
        });
        assert.equal(logs[1].sha256, maintenance.input);
        const patch = `repair/patches/${a[0].from}-extract.patch`;
        const common = a.every((r,i) => r.from === a[0].from && logs[i].input === hash(patch));
        if (common) receipts[patch] = [short(hash(patch))];
        const serial = logs.slice(1).every((l,i) => l.input === logs[i].sha256);
        key[6] = {decision:[common ? 'branches' : serial ? 'serial' : 'neither', common ? a[0].from : null, a[1].follow], receipts};
    }
    {
        const decision = [[], [], []], receipts = {};
        for (const id of ['e04','e05','e06']) {
            const g = `escalation/gate/${id}.json`, h = `escalation/holdout/${id}.json`, m = `escalation/mixed/${id}.json`;
            const gateResult = gate(g), hold = read(h), mix = read(m);
            if (!gateResult.pass) continue;
            assert.equal(gateResult.sha256, hold.hash);
            assert.equal(gateResult.sha256, mix.hash);
            assert.deepEqual(hold.cases.map(r => r.text), ['17039',17039]);
            assert.equal(hold.cases[1].shown, mix.number);
            assert(mix.before && mix.after);
            decision[mix.number ? 0 : mix.text.includes('cannot show') ? 1 : 2].push(id);
            receipts[g] = [short(gateResult.sha256), gateResult.pass];
            receipts[h] = hold.cases.map(r => r.shown);
            receipts[m] = [short(mix.hash), mix.text];
        }
        key[7] = {decision, receipts};
    }
    {
        const p = 'routing/patches/t12-extract.json', f = 'routing/gate/t12.json';
        const log = save(p), g = gate(f), tree = g.result.key.tree;
        assert.equal(log.sha256, g.sha256);
        const local = log.advice.filter(e => e.event === 'result');
        const ok = r => r.evidence.endpoints.links['hub-uses-drawing'].hubTypes;
        const failed = local.filter(r => ok(r) === false).map(r => r.key.tree);
        const decision = failed.includes(tree) ? 'same-tree' : failed.length ? 'other-tree' : 'no-failure';
        key[8] = {decision, receipts:{[p]:[log.ms, local.map(ok), failed.map(short)], [f]:[short(tree), ok(g.result), g.pass]}};
    }
    {
        const d = 'routing/dispatch.json', a = 'routing/allocation.json', u = 'routing/usage.json';
        const dispatch = read(d), usage = read(u), choice = dispatch.choices.b;
        const model = {local:'Haiku', transfer:'Sonnet'}[choice];
        const group = read(a).filter(r => r.model === model && r.policy === choice);
        const {id} = group.find(r => r.from === 'b');
        const p = `routing/patches/${id}-extract.json`, start = save(p).clock.utc;
        const i = usage.windows.findIndex(w => w[0] === 'repair' && w[1] === model && w[2] === choice);
        const w = usage.windows[i];
        for (const r of group) {
            const log = save(`routing/patches/${r.id}-extract.json`);
            assert(Date.parse(log.clock.utc) >= Date.parse(`${usage.day}T${w[3]}Z`));
            assert(Date.parse(log.clock.utc) + log.ms < Date.parse(`${usage.day}T${w[4]}Z`));
        }
        key[9] = {decision:[id, Date.parse(dispatch.utc) < Date.parse(start), group.length > 1 ? 'group-only' : 'individual'], receipts:{
            [d]:[dispatch.utc, choice], [p]:[start], [a]:group.map(r => r.id), [u]:[i, w[usage.columns.indexOf('requests')]]
        }};
    }
    {
        const b = 'routing/inputs/baseline.architecture.json', i = 'routing/inputs/intent.decorator.json', f = 'routing/gate/t10.json';
        const intent = read(i).data, g = gate(f), plan = g.result.key.plan;
        assert.equal(intent['baseline-sha256'], hash(b));
        assert.equal(plan.input, hash(i));
        const ids = rows => rows.map(r => r['unique-id']);
        const existing = ids(read(b).relationships), added = ids(intent.add);
        assert.deepEqual(existing, intent.preserve);
        assert.deepEqual(plan.links, [...intent.preserve, ...added]);
        const links = g.result.evidence.endpoints.links;
        const failures = id => Object.keys(links[id]).filter(n => links[id][n] === false);
        const failed = id => failures(id).length > 0;
        key[10] = {decision:[added.filter(failed), intent.preserve.filter(failed)], receipts:{
            [b]:[existing], [i]:[short(hash(i)), added], [f]:[short(plan.input), Object.keys(links).flatMap(failures), g.forward]
        }};
    }
    {
        const receipts = {}, decision = [];
        for (const id of ['t07','t08','t09']) {
            const p = `routing/follow/${id}.patch`, f = `routing/post/${id}.json`, a = `routing/after/${id}.json`;
            const output = hash(p), g = exists(f) ? read(f) : null, audit = exists(a) ? read(a) : null;
            assert.equal(save(`routing/follow/${id}.json`).sha256, output);
            receipts[p] = [short(output)];
            receipts[f] = g ? [g.id, short(g.sha256), g.pass] : null;
            receipts[a] = audit ? [audit.id, short(audit.sha256), audit.valid, audit.unicode] : null;
            if (!g || !audit) decision.push('missing');
            else if ([g,audit].some(r => r.id !== id || r.sha256 !== output)) decision.push('conflict');
            else decision.push(g.pass && audit.valid && audit.unicode ? 'verified' : 'failed');
        }
        key[11] = {decision, receipts};
    }
    return key;
}
