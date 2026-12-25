import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const read = file => JSON.parse(readFileSync(file));
const summary = read('summary.json');
const expected = read('reference/results/lenses.json').rows.map(r => r.id);
assert.equal(new Set(expected).size, 59);
const advanced = [];
for (const [id, team] of Object.entries(summary)) {
    const rows = read(`scores/repair${id}/results/probe.json`).rows;
    const passed = new Set(rows.filter(r => isDeepStrictEqual(r.actual, r.expected)).map(r => r.id));
    const journey = ['cli', 'mcp', 'rest', 'browser.screen', 'browser.designer'].every(k => passed.has(k));
    assert.equal(journey, team.repair.journey);
    assert.equal(team.disposition, read(`second/${id}/status.json`).disposition);
    if (team.disposition !== 'progress') continue;
    advanced.push(id);
    assert(journey);
    const lenses = read(`scores/second${id}/results/lenses.json`).rows;
    assert.deepEqual(lenses.map(r => r.id), expected);
    assert.equal(lenses.length, team.second.lensObservations);
    for (const row of lenses) assert.deepEqual(row.actual, row.expected, row.id);
    assert.deepEqual(team.second.lenses, []);
}
assert.deepEqual(advanced.sort(), ['A', 'C', 'E', 'F']);
