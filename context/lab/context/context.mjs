import { readFileSync } from 'node:fs';
import { basename, dirname, join, matchesGlob, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const here = import.meta.dirname;
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const require = createRequire(import.meta.url);
const Ajv = require('ajv/dist/2020');
// CALM 1.4 uses the JSON Pointer /defs/decorator, not /$defs/decorator.
const schema = new Ajv()
    .addKeyword('defs')
    .addSchema(require('@finos/calm-schema/schema/decorators.json'));
const valid = schema.compile(read(join(here, 'binding.schema.json')));
function check(ok, message) {
    if (!ok) throw Error(message);
}

export function load(file = join(here, 'hub.decorator.json')) {
    const raw = readFileSync(file);
    const doc = JSON.parse(raw);
    if (!valid(doc)) throw Error(schema.errorsText(valid.errors));
    const data = doc.data;
    const target = doc.target[0];
    check(target && basename(target) === target, 'Expected a local sibling architecture');
    const bytes = readFileSync(join(dirname(file), target));
    check(
        hash(bytes) === data['architecture-sha256'],
        'Architecture digest changed. Review the bindings.'
    );
    const model = JSON.parse(bytes);
    const nodes = model.nodes.map((n) => n['unique-id']);
    const same = (keys) => keys.length === nodes.length && nodes.every((n) => keys.includes(n));
    check(
        new Set(nodes).size === nodes.length &&
            same(doc['applies-to']) &&
            same(Object.keys(data.bindings)),
        'Bindings must cover each node exactly once'
    );
    check(
        !model.controls &&
            !model.flows &&
            model.$schema === 'https://calm.finos.org/release/1.4/meta/calm.json',
        'Expected the CALM 1.4 node-control profile'
    );
    const calls = model.relationships.map((r) => {
        const c = r['relationship-type'].connects;
        check(
            c && nodes.includes(c.source.node) && nodes.includes(c.destination.node) && !r.controls,
            'Expected a call between known nodes with controls on nodes only'
        );
        return { edge: r['unique-id'], caller: c.source.node, callee: c.destination.node };
    });
    const ids = new Set();
    const rules = [];
    for (const node of model.nodes)
        for (const c of Object.values(node.controls ?? {})) {
            const config = c.requirements?.[0]?.config;
            const id = config?.['control-id'];
            check(
                id &&
                    !ids.has(id) &&
                    c.requirements.length === 1 &&
                    ['live', 'retired'].includes(config.state) &&
                    config.description,
                'Unsupported or duplicate rule'
            );
            ids.add(id);
            if (config.state === 'live')
                rules.push({ id, node: node['unique-id'], text: config.description });
        }
    rules.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
    return { data, rules, calls, digest: hash(raw), target };
}

const options = { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 };
export function git(...args) {
    return execFileSync('git', ['--literal-pathspecs', ...args], {
        ...options,
        stdio: ['pipe', 'pipe', 'pipe'],
    });
}
const lines = (text) => text.split('\0').filter(Boolean);
export function facts(range, root) {
    const revisions = range.split('..');
    check(
        revisions.length === 2 && revisions.every((r) => /^[a-zA-Z0-9_][a-zA-Z0-9_.~^/-]*$/.test(r)),
        'Expected two Git revisions, e.g. HEAD^..HEAD'
    );
    const [base, head] = revisions.map((r) => {
        const id = git('rev-parse', '--verify', '--end-of-options', r + '^{}').trim();
        check(
            ['commit', 'tree'].includes(git('cat-file', '-t', id).trim()),
            'Expected a commit or tree'
        );
        return id;
    });
    const diff = [
        'diff',
        '--no-ext-diff',
        '--no-textconv',
        '--no-renames',
        '--no-color',
        '--no-relative',
    ];
    const paths = lines(git(...diff, '--name-only', '-z', base, head, '--')).sort();
    const files = paths.filter((f) => f.startsWith(root) && f.endsWith('.java'));
    const units = [];
    const issues = [];
    for (const file of files) {
        const patch = git(...diff, '--unified=0', '--inter-hunk-context=0', base, head, '--', file);
        const hunks = [...patch.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)];
        if (!hunks.length) issues.push('No text hunk: ' + file);
        for (const [index, revision] of [base, head].entries()) {
            const ranges = [];
            for (const h of hunks) {
                const start = Number(h[1 + index * 2]),
                    length = Number(h[2 + index * 2] ?? 1);
                if (length) ranges.push(start + ':' + (start + length - 1));
            }
            if (!ranges.length) continue;
            const source = git('cat-file', 'blob', revision + ':' + file);
            units.push({ file, side: index ? 'after' : 'before', ranges, source });
        }
    }
    if (units.length) {
        const input = units
            .map(
                ({ ranges, source }, i) =>
                    [i, ranges.join(','), Buffer.from(source).toString('base64')].join('\t') + '\n'
            )
            .join('');
        const results = execFileSync('java', ['-Dfile.encoding=UTF-8', join(here, 'JavaFacts.java')], {
            ...options,
            input,
        });
        for (const line of results.split('\n').filter(Boolean)) {
            const [i, invalid, methods, refs] = line.split('\t');
            Object.assign(units[i], {
                methods: methods.split(',').filter(Boolean),
                refs: refs.split(',').filter(Boolean),
            });
            if (invalid === 'true') issues.push('Parse error: ' + units[i].side + ' ' + units[i].file);
        }
        check(
            units.every((u) => u.methods),
            'Parser did not return all units'
        );
    }
    const present = new Set(lines(git('ls-tree', '-rz', '--name-only', head, '--')));
    return { base, head, files, units, issues, present, outside: paths.length - files.length };
}

export function select(model, change, mode = 'callers') {
    const { data, calls, rules, digest, target } = model;
    const { base, head, files, units, issues, present, outside } = change;
    const owners = new Set(),
        reasons = [],
        warnings = [...issues];
    for (const file of files) {
        const path = file.slice(data.root.length);
        const sides = units.filter((u) => u.file === file);
        let mapped = false;
        for (const [node, binding] of Object.entries(data.bindings)) {
            const pattern = binding.files.find((f) => matchesGlob(path, f));
            if (pattern) {
                reasons.push({ node, file, kind: 'file', match: pattern });
                owners.add(node);
                mapped = true;
            }
            if (mode === 'paths') continue;
            for (const { side, methods, refs } of sides) {
                for (const [p, names] of Object.entries(binding.methods ?? {})) {
                    if (!matchesGlob(path, p)) continue;
                    for (const method of methods.filter((m) =>
                        names.some((glob) => matchesGlob(m, glob))
                    )) {
                        reasons.push({ node, file, kind: 'method', side, match: method });
                        owners.add(node);
                        mapped = true;
                    }
                }
                for (const name of binding.references ?? [])
                    if (refs.includes(name))
                        reasons.push({ node, file, kind: 'reference', side, match: name });
            }
        }
        if (!mapped) warnings.push('No owner: ' + file);
    }
    if (mode === 'callers')
        for (const { edge, caller, callee } of calls)
            if (owners.has(callee)) {
                reasons.push({ node: caller, kind: 'caller', match: edge, callee });
            }
    const nodes = new Set(reasons.map((r) => r.node));
    const selected = rules.filter((r) => nodes.has(r.node) || mode === 'all');
    const tests = [...new Set(selected.flatMap((r) => data.bindings[r.node].tests))].sort();
    for (const test of tests) if (!present.has(test)) warnings.push('Test absent at head: ' + test);
    if (!files.length) warnings.push('No Java changes in scope');
    if (!selected.length) warnings.push('No rules selected. Check scope manually.');
    return {
        base,
        head,
        repository: data.repository,
        mapRevision: data.revision,
        model: target,
        architecture: data['architecture-sha256'],
        binding: digest,
        scope: data.root,
        outside,
        files,
        reasons,
        rules: selected,
        tests: tests.filter((t) => present.has(t)),
        warnings,
    };
}

export const ruleText = (rules) => rules.map((r) => `${r.id} [${r.node}] ${r.text}`).join('\n');
export function render(r) {
    const info = [
        `Advisory · ${r.base.slice(0, 10)}..${r.head.slice(0, 10)} · model ${r.architecture.slice(0, 10)} · map ${r.binding.slice(0, 10)}`,
        `${r.files.length} Java files under ${r.scope} · ${r.outside} outside scope`,
    ];
    for (const node of new Set(r.rules.map((rule) => rule.node))) {
        const why = r.reasons.find((a) => a.node === node);
        if (why)
            info.push(
                `${node}: ${why.file ? basename(why.file) + ' ' : ''}${why.kind}${why.kind === 'file' ? '' : ' ' + why.match}`
            );
    }
    if (r.rules.length) info.push(ruleText(r.rules));
    if (r.tests.length) info.push('Related tests (not run): ' + r.tests.join(', '));
    if (r.warnings.length)
        info.push(
            `Review ${r.warnings.length} warning(s): ` +
                r.warnings.slice(0, 3).join('; ') +
                (r.warnings.length > 3 ? ' · see --json for all' : '')
        );
    return info.join('\n') + '\n';
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        const { values, positionals } = parseArgs({
            allowPositionals: true,
            options: {
                diff: { type: 'string' },
                mapping: { type: 'string' },
                json: { type: 'boolean' },
                help: { type: 'boolean' },
            },
        });
        const usage = 'calm context --diff BASE..HEAD [--mapping hub.decorator.json] [--json]';
        if (values.help) {
            console.log(usage);
            process.exit(0);
        }
        check(positionals.length === 1 && positionals[0] === 'context' && values.diff, usage);
        const model = load(values.mapping);
        check(git('rev-parse', '--show-prefix').trim() === '', 'Run from the repository root');
        const result = select(model, facts(values.diff, model.data.root));
        process.stdout.write(values.json ? JSON.stringify(result, null, 2) + '\n' : render(result));
    } catch (e) {
        console.error(e.stderr?.trim() || e.message);
        process.exitCode = 2;
    }
}
