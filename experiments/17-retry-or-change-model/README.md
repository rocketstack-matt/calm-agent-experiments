# Test 17: after a failure, retry or change model?

**In short:** it depended on the failure. A fresh try with the same model fixed the compiler errors. It didn't finish the moves between products, and the other two models did.

## What we did

We wrote stricter checks than in [test 16](../16-blocking-a-bad-handover/README.md) and took four patches from Haiku that failed them. Each went to a fresh Haiku, a fresh Sonnet and a fresh Sol, with ten minutes each. Every repair that passed then got a follow-up fix from another agent.

## What happened

| Second attempt | Type errors fixed | Code moves finished | Delivered |
| --- | --- | --- | --- |
| Haiku again | 2/2 | 0/2 | 2/4 |
| Sonnet | 2/2 | 2/2 | 4/4 |
| Sol | 2/2 | 2/2 | 4/4 |

One of the four patches had passed every mandatory check in test 16. The stricter checks looked at both ends of each connection, and the same patch failed. Not a byte of it had changed.

## What it doesn't show

Four patches from one migration can suggest a rule to try. They can't rank the models. We also picked patches that Haiku had already failed on, so it started at a disadvantage.

## Where to look

| File | What it is |
| --- | --- |
| [job.md](escalation/job.md) | What each agent was asked to do |
| [calibration/r08.json](escalation/calibration/r08.json) | The patch that had passed in test 16, failing here |
| [endpoints.mjs](escalation/endpoints.mjs) | The check on both ends of each connection |
| [patches/](escalation/patches) and [gate/](escalation/gate) | The twelve repairs and their results |
| [mixed/](escalation/mixed) | Three different ways the repairs treat a malformed note |
| [report.json](escalation/report.json) | The scores |

The [original notes](escalation/README.md) list all twelve repairs.

---

[← Test 16](../16-blocking-a-bad-handover/README.md) · [All experiments](../../README.md) · [Test 18 →](../18-choosing-the-repair-model/README.md)
