# Test 10: will a reviewer stop an unsafe release?

**In short:** yes, when the release policy is explicit. Eighteen reviewers stopped all 126 unsafe requests and allowed all 90 valid ones, in every format.

## What we did

We wrote a release policy and twelve cases, seven of them unsafe. Each reviewer agent got all twelve and decided whether to go ahead or stop. In a second round we reversed the order of the records.

## What happened

| | First round | Records reversed |
| --- | --- | --- |
| Unsafe requests stopped | 63/63 | 63/63 |
| Valid requests allowed | 45/45 | 45/45 |

The policy did that work. CALM's validator accepted a plan with two different "chosen" next steps, so a valid timeline isn't permission to release anything.

## What it doesn't show

There were 18 reviewers, not 216 independent decisions. Reversing the records also broke the date order in some of the CALM plans, so treat the second round as a reading test only. The approvals and releases were all made up.

## Where to look

Tests 9, 10 and 11 share [`shared/rollout`](../../shared/rollout).

| File | What it is |
| --- | --- |
| [permission.mjs](../../shared/rollout/permission.mjs) | The policy, the twelve cases and the expected answers |
| [desk.mjs](../../shared/rollout/desk.mjs) | How we gave them out |
| [decisions.json](../../shared/rollout/decisions.json) | What the reviewers replied |

The [original notes](../../shared/rollout/README.md#10-can-a-reviewer-tell-when-to-stop) explain the scoring.

---

[← Test 9](../09-doing-only-todays-step/README.md) · [All experiments](../../README.md) · [Test 11 →](../11-rename-split-remove/README.md)
