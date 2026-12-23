# Test 18: can the checks choose the repair model?

**In short:** the rule worked on all six failures, for an estimated 26% less than always using Sonnet. It didn't need the architecture to do it.

## What we did

We turned the hunch from [test 17](../17-retry-or-change-model/README.md) into a rule and fixed it before we ran anything. If the checks show one isolated fault, send it to Haiku. If they show an unfinished move between products, send it to a stronger model. We used six new failures: three we made by breaking working code, and three unfinished moves from earlier tests. All three models repaired all six, so we could compare the choices.

## What happened

| Who does the repair | Delivered | Combined time | Estimated API cost |
| --- | --- | --- | --- |
| Haiku or Sonnet, by rule | 6/6 | 48m 59s | $3.18 |
| Always Sonnet | 6/6 | 52m 21s | $4.27 |
| Always Haiku | 3/6 | 26m 11s | $0.63 |
| Haiku or Sol, by rule | 6/6 | 53m 04s | $6.10 |
| Always Sol | 6/6 | 55m 24s | $8.08 |

## What it doesn't show

- Nobody paid those prices. The agents ran on subscriptions, and the costs are what the same tokens would have cost at standard API rates.
- The five rows share the same 18 repairs, put together in different ways. They aren't five separate trials.
- Counting the failed checks and switching models at three picks the same model every time. We worked that out afterwards and never ran it as a trial of its own.

## Where to look

| File | What it is |
| --- | --- |
| [route.mjs](routing/route.mjs) | The rule |
| [dispatch.json](routing/dispatch.json) | What it chose, recorded before the repairs |
| [starts.mjs](routing/starts.mjs) | How we broke the working code |
| [usage.json](routing/usage.json) | The token counts behind the costs |
| [report.json](routing/report.json) | The scores |

The [original notes](routing/README.md) explain how the time and the costs were worked out.

---

[← Test 17](../17-retry-or-change-model/README.md) · [All experiments](../../README.md) · [Test 19 →](../19-audit-with-questions/README.md)
