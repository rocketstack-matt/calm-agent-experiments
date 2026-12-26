# Test 28: which checks can we reuse?

**In short:** We reused three kinds of check. The prototype caught 7/7 planted Hub faults, but the first attempt to read an unfamiliar code change got 3/7 cases wrong.

## What we did

I wanted to know how much a team could get with CALM before writing its own tests. We tried three rules: keep work inside a boundary, give callers the same owner, and preserve the meaning of a relationship. We attached each requirement to a model and gave a separate program the observations to check. It produced a CALM control evaluation.

We replayed evidence from Canvas, Hub and the diagram providers. We also gave Haiku, Sonnet and Sol the same faulty provider and asked them to repair it. Then we tried the boundary rule on [a CLI change](https://github.com/finos/architecture-as-code/commit/0e87812c732d62d93d5d2f9c5a611dce9feef92c) we hadn't used to design the checker.

## What happened

All three agents moved from a starting point of 2/16 public and 0/12 withheld examples to 16/16 and 12/12. They knew which command to run.

The CLI should decide when to exit. A shared library shouldn't stop its caller. Looking for a function declaration rejected a harmless rename and missed a wrapper and an alias. Looking for property access got 7/7 after we'd seen the failures. That's a correction to the reader, not a second blind result.

## What it doesn't show

We still needed code to observe each system. No original test harness went away. Nor can the checker tell whether somebody has passed it a good result from the wrong build if they also change the label. So the coding agent shouldn't be the one to vouch for its own work.

## Where to look

| File | What it is |
| --- | --- |
| [Profiles](calm-verify-prototype/profiles.cjs) | How the three rules work |
| [Cases](calm-verify-prototype/cases) and [observations](calm-verify-prototype/receipts) | What the checker compares |
| [Repairs](calm-verify-prototype/repairs/results.json) | The starter and three new runs |
| [Example outputs](calm-verify-prototype/samples) | A pass, a failure and missing evidence |

The [original notes](calm-verify-prototype/README.md) explain `node replay.cjs` and the separate live checks. This is a research prototype, not a released CALM command.

---

[← Test 27](../27-matched-repairs/README.md) · [All experiments](../../README.md) · [Test 29 →](../29-five-handovers/README.md)
