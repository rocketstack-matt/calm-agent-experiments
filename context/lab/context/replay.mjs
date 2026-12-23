import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { facts, select, load, git, ruleText, render } from './context.mjs';
import { sandbox, tree } from './fixtures.mjs';

const here = import.meta.dirname;
const file = (name) => join(here, name);
const text = (name) => readFileSync(file(name), 'utf8');
const json = (name) => JSON.parse(text(name + '.json'));
const save = (name, data) => {
    const out = JSON.stringify(data, null, 2) + '\n';
    if (process.argv.includes('--record')) writeFileSync(file(name + '.json'), out);
    else assert(out === text(name + '.json'), name + ' differs from saved run');
};
for (const line of text('frozen.sha256').trim().split('\n')) {
    const [hash, name] = line.split('  ');
    assert.equal(createHash('sha256').update(text(name)).digest('hex'), hash, name);
}
const model = load(),
    { root, revision } = model.data;
const commits = git('log', '--first-parent', '--format=%H', '-20', '8eac6df485^', '--', root)
    .trim()
    .split('\n')
    .reverse();
assert.deepEqual(commits, text('commits.txt').trim().split('\n'));
const modes = ['paths', 'source', 'callers', 'all'];
const id = (letter, i) => letter + String(i + 1).padStart(2, '0');
if (!process.argv.includes('--scores-only')) {
    sandbox();
    const tasks = commits.map((sha, i) => ({
        key: id('H', i),
        range: sha + '^..' + sha,
        title: git('show', '-s', '--format=%s', sha).trim(),
    }));
    for (const [i, { path, before, after }] of json('fresh').entries()) {
        const src = git('cat-file', 'blob', revision + ':' + path);
        assert.equal(src.split(before).length, 2, path);
        assert(src.includes(before) && before !== after);
        const head = tree(revision, { [path]: src.replace(before, () => after) });
        tasks.push({ key: id('F', i), range: revision + '..' + head, title: basename(path) });
    }
    const rows = [];
    for (const { key, range, title } of tasks) {
        const change = facts(range, root);
        const result = select(model, change);
        assert(change.files.length > 0);
        if (['H01', 'F01'].includes(key)) {
            assert.equal(
                execFileSync(file('calm'), ['context', '--diff', range], { encoding: 'utf8' }),
                render(result)
            );
            assert.deepEqual(
                JSON.parse(execFileSync(file('calm'), ['context', '--diff', range, '--json'])),
                result
            );
        }
        const methods = Object.fromEntries(
            modes.map((mode) => {
                const r = select(model, change, mode);
                return [
                    mode,
                    {
                        ids: r.rules.map((a) => a.id),
                        rules: ruleText(r.rules),
                        response: mode === 'all' ? ruleText(r.rules) : render(r),
                    },
                ];
            })
        );
        rows.push({ key, title, methods, result });
        console.log(key, change.files.length, 'files');
    }
    save('predictions', rows);
    const prompts = rows.flatMap((r) =>
        modes.flatMap((m) => [r.methods[m].rules, r.methods[m].response])
    );
    const python =
        'import sys,json,tiktoken; enc=tiktoken.get_encoding("o200k_base"); print(json.dumps([len(enc.encode_ordinary(t)) for t in json.load(sys.stdin)]))';
    const sizes = JSON.parse(
        execFileSync('uv', ['run', '--with', 'tiktoken==0.14.0', 'python', '-c', python], {
            input: JSON.stringify(prompts),
        })
    );
    save('sizes', sizes);
    if (process.argv.includes('--predict-only')) process.exit(0);
}
const rows = json('predictions'),
    sizes = json('sizes'),
    one = json('one'),
    two = json('two'),
    fresh = json('fresh');
assert.equal(rows.length, 32);
assert.equal(fresh.length, 12);
assert.equal(fresh.filter((x) => x.ids.length === 1).length, 9);
assert.equal(fresh.filter((x) => !x.ids.length).length, 3);
assert.equal(new Set(fresh.flatMap((x) => x.ids)).size, 9);
assert(fresh.some((x) => !x.ids.length && fresh.some((y) => y.ids.length && y.path === x.path)));
for (const key of [one, two])
    assert.deepEqual(
        key.map((c) => c.sha),
        commits
    );
const sort = (xs) => [...new Set(xs)].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
for (const item of [...one, ...two, ...fresh]) {
    assert.equal(item.ids.length, sort(item.ids).length);
    assert(item.ids.every((id) => model.rules.some((r) => r.id === id)));
    assert(item.why.length > 0);
    if (item.sha) git('cat-file', '-e', item.sha + ':' + item.witness);
}
const list = rows.map(({ key, title, methods, result }, i) => {
    const { files, head, base, warnings, reasons, tests } = result;
    const history = i < 20;
    assert.equal(history ? head : files[0], history ? commits[i] : fresh[i - 20].path);
    const labels = history ? [one[i], two[i]] : [fresh[i - 20]];
    const targets = sort(labels.flatMap((v) => v.ids));
    const keys = {
        union: targets,
        first: sort(labels[0].ids),
        second: sort(labels.at(-1).ids),
        both: targets.filter((id) => labels.every((a) => a.ids.includes(id))),
    };
    const selections = Object.fromEntries(
        modes.map((m) => {
            const { ids, response } = methods[m];
            return [
                m,
                {
                    ids,
                    missing: targets.filter((id) => !ids.includes(id)),
                    extras: ids.filter((id) => !targets.includes(id)),
                    tokens: sizes.shift(),
                    total: sizes.shift(),
                    response,
                },
            ];
        })
    );
    return { key, title, keys, labels, files, base, head, warnings, reasons, tests, selections };
});
assert.equal(sizes.length, 0);
function summarize(rows, method, standard) {
    const s = {
        method,
        rows: rows.length,
        positive: 0,
        complete: 0,
        negative: 0,
        empty: 0,
        exact: 0,
        found: 0,
        required: 0,
        additional: 0,
        selected: 0,
        tokens: 0,
        total: 0,
    };
    for (const row of rows) {
        const { ids, tokens, total } = row.selections[method],
            target = row.keys[standard];
        const n = target.filter((id) => ids.includes(id)).length;
        if (target.length) {
            s.positive++;
            if (n === target.length) s.complete++;
        } else {
            s.negative++;
            if (!ids.length) s.empty++;
        }
        if (n === target.length && n === ids.length) s.exact++;
        s.required += target.length;
        s.found += n;
        s.selected += ids.length;
        s.additional += ids.length - n;
        s.tokens += tokens;
        s.total += total;
    }
    return s;
}
const history = list.slice(0, 20),
    edits = list.slice(20);
const summary = Object.fromEntries(
    Object.entries({ history, edits }).map(([name, set]) => [
        name,
        modes.map((m) => summarize(set, m, 'union')),
    ])
);
const alternatives = Object.fromEntries(
    ['first', 'second', 'both'].map((k) => [k, summarize(history, 'callers', k)])
);
const agreement = history.filter((r) => r.keys.first.join() === r.keys.second.join()).length;
const report = { summary, alternatives, agreement, list, rules: model.rules };
save('report', report);
for (const data of Object.values(summary)) console.table(data);
console.table(alternatives);
console.log('Exact label agreements:', agreement);
