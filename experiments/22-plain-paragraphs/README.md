# Test 22: does the large migration need an index?

**In short:** not to write the code from a good note. With the design in ordinary paragraphs, 7 of 12 migrations met it and survived a follow-up fix, against 4 of 6 for indexed prose and 4 of 6 for CALM.

## What we did

In [tests 13](../13-canvas-migration/README.md), [14](../14-automated-checks/README.md) and [15](../15-stronger-checks/README.md) the Markdown always had component IDs, named connections and numbered decisions. This time we added a third version of the same design, written as ordinary paragraphs. An agent that didn't know what we were comparing did the rewriting, and a second one checked it for anything lost or added.

There were 24 new migrations. Half were done in one go and half were split into three steps with a fresh agent for each. Every one was then given to a fresh agent with the same small bug to fix. The paragraphs had two runs for each model and way of working, and the other two versions had one. There was no brief-only group, and nobody got a checking tool.

## What happened

| What we measured | Plain paragraphs | Indexed prose | CALM |
| --- | --- | --- | --- |
| Both diagrams work | 8/12 | 4/6 | 4/6 |
| **Met the design and survived the fix** | **7/12** | **4/6** | **4/6** |
| Passed the full check | 6/12 | 4/6 | 4/6 |
| Met the library's type rules too | 3/12 | 2/6 | 2/6 |

The model made far more difference than the format. Here is the second row again, split by model:

| Model | Plain paragraphs | Indexed prose | CALM |
| --- | --- | --- | --- |
| Haiku | 0/4 | 0/2 | 0/2 |
| Sonnet | 3/4 | 2/2 | 2/2 |
| Sol | 4/4 | 2/2 | 2/2 |

Two migrations account for the whole gap between the paragraphs and the other two. Two Sonnet agents had identical paragraphs, and one of them (W12) missed the four workflows that build Hub's image when only the drawing library changes. One Sol migration (W10) installed and built, then failed one of the editor's own tests.

Three of Haiku's eight submissions changed nothing at all. They're still in the count. All seven of the Sonnet migrations that passed the full check had put the code they moved on looser type rules than the rest of the shared library.

## What it doesn't show

It doesn't show that the three versions are equivalent. The samples are small and it's one migration.

The note was also a careful one. It names the packages, the files and what each part is responsible for, it was written from decisions we'd already worked out, and the right one was handed over for each step. We didn't test writing a note from scratch, finding it among many others or keeping it right as the system changes. [Test 23](../23-two-hundred-changes/README.md) is about that last part.

Two agents (W03 and one step of S04) looked at the local commit history when they'd been told not to. It held a single commit, so there was nothing in it to find, and we left them in.

## Where to look

| File | What it is |
| --- | --- |
| [plain/whole.md](note/plain/whole.md) | The design in ordinary paragraphs |
| [inputs/whole/direction.md](note/inputs/whole/direction.md) | The same design as indexed prose |
| [inputs/whole/baseline.architecture.json](note/inputs/whole/baseline.architecture.json) and [intent.decorator.json](note/inputs/whole/intent.decorator.json) | The same design in CALM |
| [comparison.md](note/comparison.md) | How the three versions were checked against each other |
| [allocation.json](note/allocation.json) | Which run had which model and which version |
| [follow/w07.json](note/follow/w07.json) and [follow/w12.json](note/follow/w12.json) | Two agents, the same paragraphs and different results |
| [report.json](note/report.json) | All the scores |

The [original notes](note/README.md) go through every measurement.

---

[← Test 21](../21-audit-without-questions/README.md) · [All experiments](../../README.md) · [Test 23 →](../23-two-hundred-changes/README.md)
