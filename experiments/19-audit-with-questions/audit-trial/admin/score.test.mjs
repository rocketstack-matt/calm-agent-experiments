import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { grade } from './score.mjs';

const key = () => JSON.parse(readFileSync(new URL('key.json',import.meta.url)));
const run = answers => grade(JSON.stringify({used:null, answers}));

test('manually cross-checked decisions and example exact source citation', () => {
    const decisions = Object.values(key()).map(k => k.decision);
    assert.deepEqual(decisions, [
        [19,['r08','r09'],15], [['r08','r11','r12'],[]], 'cast', ['r01','r02'], ['r20','unchanged'],
        ['branches','r08','Sol'], [['e04'],['e05'],['e06']], 'other-tree', ['t05',true,'group-only'],
        [['hub-uses-drawing','backend-uses-drawing'],[]], ['verified','conflict','missing']
    ]);
    const response = {3:{decision:'cast', receipts:{
        'repair/patches/r09-extract.patch':['69fb033e1b4a',1076],
        'escalation/calibration/r09.json':[false,0,1]
    }}};
    assert.deepEqual(run(response).totals,{questions:11, correct:1, evidenced:1, grounded:1, natural:1, stress:0, receiptHits:2, receiptTotal:58});
});

test('full correct example, full wrong example and missing responses', () => {
    const answers = key();
    assert.deepEqual(run(answers).totals, {questions:11, correct:11, evidenced:11, grounded:11, natural:10, stress:1, receiptHits:58, receiptTotal:58});
    for (const q of Object.values(answers)) {
        q.decision = 'unsupported';
        q.receipts = {'jobs.json':[true]};
    }
    const zero = {questions:11, correct:0, evidenced:0, grounded:0, natural:0, stress:0, receiptHits:0, receiptTotal:58};
    assert.deepEqual(run(answers).totals, zero);
    assert.deepEqual(run({}).totals, zero);
    assert.deepEqual(grade('not json').totals, zero);
    assert.equal(grade('not json').malformed, true);
});

test('wrong inference with correct receipts, unsupported decision and inaccurate typed value', () => {
    const answers = key();
    answers[1].decision = [19,['r08','r09','r11','r12'],15];
    answers[5].receipts = {};
    answers[8].receipts['routing/gate/t12.json'][2] = 'true';
    answers[10].receipts['T10.decorator.json'] = [false];
    const result = run(answers);
    assert.deepEqual(result.totals,{questions:11, correct:10, evidenced:8, grounded:7, natural:6, stress:1, receiptHits:53, receiptTotal:58});
    assert.deepEqual(result.results[10].unexpected, ['T10.decorator.json']);
    assert.deepEqual(result.results[8].missingOrWrong, ['routing/gate/t12.json']);
});

test('trusting stale summaries fails the challenge, and omitting the absence citation is not null', () => {
    const answers = key();
    answers[11].decision = ['verified','verified','verified'];
    answers[11].receipts['routing/post/t08.json'] = ['t08','36e2af3d2561',true];
    delete answers[11].receipts['routing/post/t09.json'];
    const result = run(answers);
    assert.equal(result.totals.stress, 0);
    assert.equal(result.totals.natural, 10);
    assert.deepEqual(result.results[11].missingOrWrong, ['routing/post/t08.json','routing/post/t09.json']);
});
