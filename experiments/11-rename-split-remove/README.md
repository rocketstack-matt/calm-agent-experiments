# Test 11: what survives a rename, a split and a removal?

**In short:** all nine reviewers read their record correctly, but two of the nine records were wrong by then.

## What we did

We started nine chains with the same design, 17 components and 25 calls. In each chain, one agent renamed a component, a second split it and a third removed one. A fourth agent then reconstructed the history from the record. Three chains used prose sentences, three used indexed prose and three used CALM.

## What happened

| Record | Still right at the end | What went wrong |
| --- | --- | --- |
| Prose sentences | 3/3 | |
| Indexed prose | 2/3 | One table lost two calls |
| CALM | 2/3 | One file lost two whole services |

Both mistakes happened during the split, and in both cases the next agent carried them forward. A rule about which calls must exist would have caught both. We had one for each format, and only ran them afterwards.

## What it doesn't show

Three chains per format is very few. The prose sentences gave every component's ID, role, file and direct calls, so they were closer to a model than to ordinary notes.

## Where to look

Tests 9, 10 and 11 share [`shared/rollout`](../../shared/rollout). In `records/`, the first number is the chain and `v0` to `v3` are the versions.

| File | What it is |
| --- | --- |
| [index2-v1.md](../../shared/rollout/records/index2-v1.md) and [index2-v2.md](../../shared/rollout/records/index2-v2.md) | The table before and after it lost two calls |
| [calm2-v1](../../shared/rollout/records/calm2-v1.architecture.json) and [calm2-v2](../../shared/rollout/records/calm2-v2.architecture.json) | The CALM file before and after it lost two services |
| [history.mjs](../../shared/rollout/history.mjs) | The starting design and the three changes |
| [records.mjs](../../shared/rollout/records.mjs) | The Markdown check that would have caught it |
| [repairs.json](../../shared/rollout/repairs.json) | Four later attempts to repair the two bad records |

The [original notes](../../shared/rollout/README.md#11-can-the-next-team-trust-what-it-inherits) have the rest.

---

[← Test 10](../10-stopping-an-unsafe-release/README.md) · [All experiments](../../README.md) · [Test 12 →](../12-review-skill/README.md)
