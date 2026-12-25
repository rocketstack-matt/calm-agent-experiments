import {
    cpSync,
    copyFileSync,
    readFileSync,
    readdirSync,
    writeFileSync,
    mkdirSync,
    mkdtempSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { observe } from './observe.mjs';
import kit from '../calm.cjs';
const root = resolve(import.meta.dirname, '..'),
    tmp = mkdtempSync(root + '/../regrade-');
const provider = 'calm-hub-extensions/ea-layers';
const policy = kit.resolve(root + '/cases/meaning/intent.json'),
    pub = kit.resolve(root + '/cases/layers/intent.json');
const results = [];
for (const name of ['trial', 'haiku', 'sonnet', 'sol']) {
    const work = root + '/../verification-agents/' + name,
        dir = tmp + '/' + name;
    cpSync(root + '/../semrepair/initial/A', dir, { recursive: true });
    const files = root + '/repairs/' + name;
    mkdirSync(files, { recursive: true });
    if (name !== 'trial')
        for (const file of [
            'calm.cjs',
            'tools/observe.mjs',
            'tools/check.sh',
            'cases/layers/intent.json',
            'cases/layers/spec.json',
            'cases/layers/architecture.json',
        ])
            assert.deepEqual(
                readFileSync(work + '/' + file),
                readFileSync(root + '/' + file)
            );
    for (const file of ['project.js', 'project.test.js']) {
        if (name !== 'trial')
            copyFileSync(
                `${work}/${provider}/${file}`,
                `${dir}/${provider}/${file}`
            );
        copyFileSync(`${dir}/${provider}/${file}`, `${files}/${file}`);
    }
    const npm = (...args) =>
        execFileSync('npm', [...args, '-w', provider], {
            cwd: dir,
            encoding: 'utf8',
            env: {
                PATH: process.env.PATH,
                HOME: dir,
                npm_config_offline: 'true',
            },
        });
    npm('run', 'build');
    const log = npm('test');
    writeFileSync(files + '/units.txt', log.replaceAll(dir, '<checkout>'));
    const fresh = await observe(`${dir}/${provider}`, policy);
    const answers = kit.evaluate(policy, fresh).report.checks;
    const publicScore = answers
        .slice(0, 16)
        .filter((c) => c.outcome === 'passed').length;
    const unseen = answers
        .slice(16, 28)
        .filter((c) => c.outcome === 'passed').length;
    const records = [];
    for (const run of readdirSync(work).filter((s) => s.startsWith('run-'))) {
        const data = kit.load(`${work}/${run}/evidence.json`);
        const report = kit.load(`${work}/${run}/result/evaluation.json`).data;
        const decision = kit.evaluate(pub, data);
        assert.equal(decision.evaluation.data.status, report.status);
        assert.equal(
            kit.sha(kit.encode(decision.report)),
            report['report-sha256']
        );
        if (data.source.binary === fresh.source.binary)
            for (const [id, row] of Object.entries(data.rows))
                assert.deepEqual(row, fresh.rows[id]);
        records.push({
            run,
            hash: data.source.binary,
            score: decision.report.checks.filter((c) => c.outcome === 'passed')
                .length,
            at: report['evaluated-at'],
        });
    }
    records.sort((a, b) => a.at.localeCompare(b.at));
    assert.equal(records.at(-1).hash, fresh.source.binary);
    assert.equal(records[0].hash, results[0]?.binary ?? fresh.source.binary);
    writeFileSync(
        root + '/receipts/meaning/' + name + '.json',
        kit.encode(fresh)
    );
    const row = {
        name,
        binary: fresh.source.binary,
        publicScore,
        unseen,
        misses: answers
            .slice(0, 28)
            .filter((c) => c.outcome !== 'passed')
            .map((c) => c.check),
        unitTests: Number(log.match(/pass (\d+)/)[1]),
        records,
    };
    console.log(name, publicScore, unseen, row.unitTests, row.misses);
    results.push(row);
    const input = dir + '/answers.json';
    execFileSync(
        'node',
        [
            root + '/../semrepair/score.mjs',
            dir + '/' + provider,
            input,
            'independent',
        ],
        { cwd: dir }
    );
    const independent = kit.load(input);
    assert.equal(independent.matches.public, publicScore);
    assert.equal(independent.matches.unseen, unseen);
    writeFileSync(
        files + '/independent.json',
        kit.encode({
            matches: independent.matches,
            failures: independent.failures,
        })
    );
}
writeFileSync(root + '/repairs/results.json', kit.encode(results));
