# Test 23: does a record stay right for 200 changes?

**In short:** CALM didn't keep the record any more accurate than ordinary dated notes. Nearly every mistake was made the first time something needed writing down, and very few were ever put right.

## What we did

In [test 22](../22-plain-paragraphs/README.md) we handed over a note that was already right. This time agents had to keep the record themselves.

We took the last 200 changes merged into CALM Hub and its web app, from 22 October to 23 December 2026, and replayed them in order. Haiku, Sonnet and Sol each kept three records: dated notes, indexed prose and CALM. That makes nine histories, all starting from the same 24 statements. Every change went to a fresh agent, which got the record as the last agent had left it, the pull request with its discussion, and the code.

Before that started, two reviewers decided which changes needed recording. They agreed on 167 of the 200, and we settled the other 33 from the sources, after I'd ruled that an approved pull request counts as a decision. That gave 100 changes that needed an update and 100 that didn't.

After every 25 changes, a fresh developer got one record and nothing else, and wrote a small piece of code from it.

## What happened

| Record | Updates missed or incomplete | Facts right at the end | Coding tasks passed |
| --- | --- | --- | --- |
| Dated notes | 64/300 | 244/294 | 20/24 |
| Indexed prose | 46/300 | 258/294 | 20/24 |
| CALM | 69/300 | 244/294 | 22/24 |

The model made far more difference than the format. Here are the missed updates again, split by model:

| Model | Dated notes | Indexed prose | CALM |
| --- | --- | --- | --- |
| Haiku | 49/100 | 35/100 | 50/100 |
| Sonnet | 10/100 | 7/100 | 16/100 |
| Sol | 5/100 | 4/100 | 3/100 |

We counted 188 gaps, and 187 of them were there from the first time the fact needed writing down. Agents put right 12, later decisions replaced 40, and 136 were still there at the end. In 134 of the 179 missed updates the agent had edited the record and still not got it all down.

All 600 versions of the CALM files passed validation, including the ones with decisions missing.

## What it doesn't show

It doesn't rank the formats. There is one history for each model and format, and 200 changes was two months of work on one system.

One of the coding tasks was ambiguous. Without it the scores are 18, 18 and 19 out of 21, so there's no real advantage for CALM in the code.

This tested CALM as a place to write things down. The CALM files were mostly sentences attached to components by ID. The agents had no record of what each change was meant to do, no tool to pick out the part of the model they needed and no check of the model against the code.

The dated notes could only be added to, and the other two were edited in place, so we can't separate that format from the way it was edited. Whether a record's wording covered a fact was a judgement, and agents made it.

## Where to look

| File | What it is |
| --- | --- |
| [protocol.md](hub-drift/chronicle/protocol.md) | The rules, fixed before the run |
| [start/](hub-drift/chronicle/start) | The same 24 statements in the three formats |
| [key.json](hub-drift/chronicle/key.json) | Which changes needed an update, and what it had to say |
| [study/](hub-drift/chronicle/study) | Every version of every record. The first digit is the model (0 Haiku, 1 Sonnet, 2 Sol) and the second is the format (0 dated notes, 1 indexed prose, 2 CALM) |
| [checkpoint/gaps100.tsv](hub-drift/chronicle/checkpoint/gaps100.tsv) | What each record missed between changes 76 and 100, with the reason. There's one of these for each block |
| [checkpoint/code/](hub-drift/chronicle/checkpoint/code) | How each piece of code did |
| [report.json](hub-drift/chronicle/report.json) | All the scores |

For one gap that reached the code, compare what [Haiku](hub-drift/chronicle/study/02/write/100/hub.architecture.json), [Sonnet](hub-drift/chronicle/study/12/write/100/hub.architecture.json) and [Sol](hub-drift/chronicle/study/22/write/100/hub.architecture.json) had written about extension search by change 100.

## What I've left out

I haven't included the `packets` folder, which holds copies of the 200 pull requests and their discussions. They're other people's words, some have email addresses in them, and you can read the originals on GitHub. [sources.tsv](hub-drift/history-prep/sources.tsv) lists the commits, and [freeze.json](hub-drift/chronicle/freeze.json) has the checksum of each packet.

That means `audit.mjs` won't run from this copy. Rebuilding the answer key and recalculating the scores both still work, and `verify.sh` does both.

The [original notes](hub-drift/README.md) go through every measurement.

---

[← Test 22](../22-plain-paragraphs/README.md) · [All experiments](../../README.md) · [Test 24 →](../24-extension-framework/README.md)
