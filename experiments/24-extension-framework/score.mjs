import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const read = file => JSON.parse(readFileSync(file));
const summary = read('summary.json');
const complete = { spec: [], calm: [] };
for (const [id, team] of Object.entries(read('inputs.json').teams)) {
    assert.deepEqual(summary[id].assignment, team);
    const { rows } = read(`scores/${id}/results/probe.json`);
    const matches = new Map(rows.map(r => [r.id, isDeepStrictEqual(r.actual, r.expected)]));
    assert.equal(matches.size, rows.length);
    assert.deepEqual(summary[id].probe, {
        rows: rows.length,
        differences: rows.filter(r => !matches.get(r.id)).map(r => r.id)
    });
    const journey = ['cli', 'mcp', 'rest', 'browser.screen', 'browser.designer', 'budget.shared', 'budget.recovered'];
    if (journey.every(k => matches.get(k))) complete[team[1]].push(team[0]);
}
for (const models of Object.values(complete)) assert.deepEqual(models.sort(), ['Sol', 'Sonnet']);
