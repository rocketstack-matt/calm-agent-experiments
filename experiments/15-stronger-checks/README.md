# Test 15: do stronger checks help?

**In short:** a little, perhaps. Full passes were 8 out of 12 with the checks and 6 out of 12 without. It first looked like 8 against 3, because our own test was wrong.

## What we did

We ran the [Canvas migration](../13-canvas-migration/README.md) a third time, with 30 new submissions and 30 follow-up fixes. The tool from [test 14](../14-automated-checks/README.md) now also traced which package the drawing code really came from.

## What happened

| What we measured | Guided, no checks | Guided, with checks | Brief only |
| --- | --- | --- | --- |
| Both diagrams work | 8/12 | 8/12 | 5/6 |
| Met the design and survived the fix | 8/12 | 8/12 | 0/6 |
| Full check, as first scored | 3/12 | 8/12 | 0/6 |
| **Full check, corrected** | **6/12** | **8/12** | **0/6** |
| Corrected, and meeting the library's type rules | 3/12 | 4/12 | 0/6 |

**We got a test wrong.** One of our probes deleted a shared file to see whether the build would stop. It ran inside the main checkout, where Maven could find the outer project and report success for a file that had gone. That marked five submissions down for something they had done correctly, all in the group without checks. We kept both scores.

The last row is an extra question we asked afterwards. Nine submissions had got the code they moved to compile by giving it TypeScript settings of its own, looser than the rest of the shared library's.

The stronger check did catch both of the incomplete handovers among the six it watched. Both were handed over anyway, because the check was only advice. That led to [test 16](../16-blocking-a-bad-handover/README.md).

## What it doesn't show

Each combination ran once. We also threw away the whole first attempt when a build disturbed the shared dependencies.

## Where to look

| File | What it is |
| --- | --- |
| [relationships.mjs](links/relationships.mjs) | The check that traces the drawing code |
| [extract-old/s15.json](links/extract-old/s15.json) and [extract-new/s15.json](links/extract-new/s15.json) | The same handover under the old check and the new one |
| [boundary.mjs](links/boundary.mjs) and [rooted/](links/rooted) | How we found and corrected our own mistake |
| [strict/](links/strict) | The type rules |
| [report.json](links/report.json) | All the scores, original and corrected |

The [original notes](links/README.md) go through every measurement.

---

[← Test 14](../14-automated-checks/README.md) · [All experiments](../../README.md) · [Test 16 →](../16-blocking-a-bad-handover/README.md)
