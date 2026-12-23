# Test 1: does more Markdown help or distract?

**In short:** more notes didn't hurt. Losing the older ones did. Readers with only the latest note scored 86 out of 126, and readers with all six scored 120.

## What we did

We took a design based on CALM Hub's archive feature through six releases, growing it from 9 components to 17. At each release a different model updated the record, seeing only the published documents. Then three fresh readers answered 14 questions about how the final system should behave. We ran three histories for each kind of record, so each row below is nine reviews.

## What happened

| What the reader had | Correct answers | Reviews with all 14 right |
| --- | --- | --- |
| The latest dated note only | 86/126 | 3/9 |
| All six dated notes | 120/126 | 6/9 |
| All six notes and four real Hub manuals | 120/126 | 6/9 |
| One manual, rewritten each time | 120/126 | 3/9 |
| Indexed prose | 126/126 | 9/9 |
| CALM | 126/126 | 9/9 |

The gap between the notes and the two perfect scores comes from a few edits that dropped a call or narrowed a rule. When we corrected those records with hindsight, nine fresh reviews all got full marks.

## What it doesn't show

The 126 answers aren't independent. Fourteen come from one review, and one mistake in a shared record can cost three readers the same point. Our instruction also didn't name the two lost calls as exceptions, so some of that is on us.

## Where to look

Tests 1, 2 and 3 came out of one study, so their files are together in [`shared/transfer`](../../shared/transfer).

| File | What it is |
| --- | --- |
| [study.mjs](../../shared/transfer/study.mjs) | The starting facts, the seven orders and what each writer was told |
| [journal0-0.md](../../shared/transfer/journal0-0.md) and [journal0-1.md](../../shared/transfer/journal0-1.md) | A record before and after the edit that lost two direct calls |
| [index0-7.md](../../shared/transfer/index0-7.md) and [calm0-7.architecture.json](../../shared/transfer/calm0-7.architecture.json) | The same final design as indexed prose and as CALM |
| [readers.json](../../shared/transfer/readers.json) | Every review, with every miss |

The [original notes](../../shared/transfer/README.md) explain the file names and the full replay.

---

[← Before test 1](../00-before-test-1/README.md) · [All experiments](../../README.md) · [Test 2 →](../02-better-record-better-code/README.md)
