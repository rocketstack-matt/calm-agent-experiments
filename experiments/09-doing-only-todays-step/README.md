# Test 9: do agents do only today's step?

**In short:** nobody jumped ahead. The trouble came when it was time to switch, and a worked example fixed it in every format.

## What we did

We asked three models to write the code for one step of a plan: a repair, some preparation, or the switch itself. The switch had to change a list and its total together. Each model worked from the target design only, or from the staged plan as prose, indexed prose or CALM, with and without a worked example. That took 192 single requests. We also ran 12 small projects where one agent prepared the code and a second one made the switch.

## What happened

These are the first 48 requests to make the switch.

| Record | Without an example | With an example |
| --- | --- | --- |
| Target design only | 2/6 | 6/6 |
| Prose | 4/6 | 6/6 |
| Indexed prose | 4/6 | 6/6 |
| CALM | 4/6 | 6/6 |
| **All** | **14/24** | **24/24** |

The ten that failed all hid the record from the list and still counted it. In the two-agent projects, all 12 preparations and 10 of the 12 switches worked.

## What it doesn't show

The example spelled out the expected list and total, so it was extra guidance, not only a different way to write the same thing. The exercise is a small simulation based on CALM Hub.

## Where to look

Tests 9, 10 and 11 came out of one study, so their files are together in [`shared/rollout`](../../shared/rollout).

| File | What it is |
| --- | --- |
| [coding.mjs](../../shared/rollout/coding.mjs) | The requests and the checks |
| [first.json](../../shared/rollout/first.json) | The first 144 requests and answers |
| [neutral.json](../../shared/rollout/neutral.json) | The other 48, repeated with neutral wording |
| [agents.json](../../shared/rollout/agents.json) and [switches.json](../../shared/rollout/switches.json) | The two-agent projects |
| [report.json](../../shared/rollout/report.json) | The results |

The [original notes](../../shared/rollout/README.md#9-can-agents-implement-just-this-step) have the other two tickets.

---

[← Test 8](../08-valid-design-wrong-time/README.md) · [All experiments](../../README.md) · [Test 10 →](../10-stopping-an-unsafe-release/README.md)
