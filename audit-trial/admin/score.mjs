import { isDeepStrictEqual as same } from 'node:util';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { verify } from './verify.mjs';

const root = dirname(import.meta.dirname);
const load = f => JSON.parse(fs.readFileSync(join(root, f)));
const gold = load('admin/key.json');
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);

// This function sees only answer bytes and the frozen key, never a packet or treatment label.
export function grade(bytes) {
    let response, malformed = false;
    try { response = JSON.parse(bytes); } catch { malformed = true; }
    const answers = object(response?.answers) ? response.answers : {};
    const results = {};
    let correct = 0, evidenced = 0, grounded = 0, receiptHits = 0, receiptTotal = 0;
    for (const [id, expected] of Object.entries(gold)) {
        const given = answers[id];
        const decision = same(given?.decision, expected.decision);
        const receipts = object(given?.receipts) ? given.receipts : {};
        const files = Object.keys(expected.receipts);
        const missingOrWrong = files.filter(f => !same(receipts[f], expected.receipts[f]));
        const unexpected = Object.keys(receipts).filter(f => !Object.hasOwn(expected.receipts, f));
        const evidence = !missingOrWrong.length && !unexpected.length;
        results[id] = {decision, evidence, missingOrWrong, unexpected};
        correct += Number(decision);
        evidenced += Number(evidence);
        grounded += Number(decision && evidence);
        receiptHits += files.length - missingOrWrong.length;
        receiptTotal += files.length;
    }
    const stress = Number(results[11].decision && results[11].evidence);
    return {
        malformed, used: typeof response?.used === 'string' ? response.used : null,
        totals: {questions:Object.keys(gold).length, correct, evidenced, grounded, natural:grounded-stress, stress, receiptHits, receiptTotal},
        results
    };
}

if (process.argv[1] === import.meta.filename) {
    const manifest = verify();
    const {arms} = load('admin/design.json');
    const reveal = process.argv.includes('--reveal');
    const rows = [], groups = {}, rounds = new Set();
    for (const file of fs.readdirSync(join(root,'responses')).sort()) {
        const m = /^([a-f0-9]{6})-(\d\d)\.json$/.exec(file);
        if (!m || !Object.hasOwn(arms, m[1])) throw Error(`Unexpected response filename: ${file}`);
        const [,code,round] = m, path = join(root,'responses',file);
        if (!fs.lstatSync(path).isFile()) throw Error(`Not a response file: ${file}`);
        const bytes = fs.readFileSync(path);
        const {totals, results, malformed, used} = grade(bytes);
        const group = reveal ? arms[code] : code;
        rounds.add(round);
        rows.push({file, group, sha256:createHash('sha256').update(bytes).digest('hex'), malformed,
            ...(reveal && {used}), ...totals, issues:Object.fromEntries(Object.entries(results).filter(([,r]) => !(r.decision && r.evidence)))});
        const summary = groups[group] ??= {reviewers:0};
        summary.reviewers++;
        for (const [name,n] of Object.entries(totals)) summary[name] = (summary[name] ?? 0) + n;
    }
    const missing = [...rounds].flatMap(round => Object.keys(arms).map(c => `${c}-${round}.json`).filter(f => !rows.some(r => r.file === f)));
    console.log(JSON.stringify({manifest, missing, groups, rows},null,2));
    if (!rows.length || missing.length || rows.some(r => r.malformed)) process.exitCode = 1;
}
