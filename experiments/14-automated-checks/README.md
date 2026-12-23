# Test 14: do automated checks help?

**In short:** not in this round. Full passes went from 7 out of 12 without the checking tool to 4 out of 12 with it, which could easily be chance.

## What we did

We repeated the [Canvas migration](../13-canvas-migration/README.md) with 30 new submissions and 30 follow-up fixes. This time half of the guided agents had a tool that tested the design as they worked.

## What happened

| What we measured | Guided, no tool | Guided, with the tool | Brief only |
| --- | --- | --- | --- |
| The one build rule the tool was made for | 8/12 | 12/12 | 0/6 |
| Both diagrams work | 8/12 | 7/12 | 4/6 |
| Met the design and survived the fix | 8/12 | 7/12 | 0/6 |
| Passed the full check | 7/12 | 4/12 | 0/6 |

All three extra failures passed the tool and then failed one of the editor's own tests, a list of features that had to be updated.

The tool also gave false comfort. All six migrations that used it for the first handover passed its checks, but two of them had moved only a file of shape definitions and left the drawing code inside Hub.

## What it doesn't show

Out of twelve matched pairs, the tool lost three, won none and tied nine. If it made no difference at all, you'd expect a split at least that lopsided about one time in four. So I can't say the checks did harm, and I certainly can't say they helped. The full check also changed after test 13, so don't compare the two.

## Where to look

The IDs, such as `s15`, are reused from test 13 but these are different submissions.

| File | What it is |
| --- | --- |
| [direction.md](gates/inputs/whole/direction.md) and [target.architecture.json](gates/inputs/whole/target.architecture.json) | The design as indexed prose and as CALM |
| [calm.mjs](gates/calm.mjs) and [plan.mjs](gates/plan.mjs) | The tool |
| [s15-extract.json](gates/patches/s15-extract.json) and [ownership/s15.json](gates/ownership/s15.json) | A handover that passed the tool, and the later check that shows the drawing code hadn't moved |
| [focused.mjs](gates/focused.mjs) | The editor tests the tool didn't run |
| [report.json](gates/report.json) | The scores |

The [original notes](gates/README.md) go through every measurement.

---

[← Test 13](../13-canvas-migration/README.md) · [All experiments](../../README.md) · [Test 15 →](../15-stronger-checks/README.md)
