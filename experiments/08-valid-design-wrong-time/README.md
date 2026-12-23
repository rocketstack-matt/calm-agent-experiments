# Test 8: can a valid design still be the wrong change?

**In short:** yes. The same finished design was rejected during preparation and accepted later, and CALM's validator accepted it both times, as it should.

## What we did

No agents this time. If a team wants to check the archive data before hiding any records, then the finished design is the wrong thing to build this week, even though everyone has agreed it. We built a CALM timeline with a current, an interim and a target design, plus a small policy check of our own, and ran 11 scenarios through it.

## What happened

| Scenario | Our check |
| --- | --- |
| Build the interim design during preparation | Accepted |
| Build the finished design during preparation | Rejected as out of scope |
| Build the finished design at the switch | Accepted |
| Build half of the switch | Rejected as out of scope |
| Switch before the data has been checked | Told to wait |

Those are five of the eleven. The rest cover things like missing approval and an out-of-date starting point.

## What it doesn't show

The policy check is ours, not part of CALM. It compares designs and doesn't look at any code. A design whose wording says to count the records wrongly still gets through it.

## Where to look

The files are in [`shared/transition`](../../shared/transition). Test 9 needs that folder too.

| File | What it is |
| --- | --- |
| [current](../../shared/transition/current.architecture.json), [prepared](../../shared/transition/prepared.architecture.json) and [target](../../shared/transition/target.architecture.json) | The three designs |
| [first.timeline.json](../../shared/transition/first.timeline.json) and [later.timeline.json](../../shared/transition/later.timeline.json) | The plan at two points in time |
| [replay.mjs](../../shared/transition/replay.mjs) | The policy check and the scenarios |
| [results.json](../../shared/transition/results.json) | The verdicts |

---

[← Test 7](../07-shortening-the-context/README.md) · [All experiments](../../README.md) · [Test 9 →](../09-doing-only-todays-step/README.md)
