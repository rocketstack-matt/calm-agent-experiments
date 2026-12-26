# Test 27: does the guide matter when the tests are the same?

**In short:** With each guide, 4/4 repairs and 4/4 follow-ups passed. The more interesting failure was in the check we'd planned to keep using.

## What we did

We took the four providers from [test 26](../26-relationship-meaning/README.md) and gave each to two fresh agents of the same model. One got indexed Markdown and one got CALM. Both got the same worked example, test command and 16 public cases. We kept 12 cases back.

For the next change, both agents in each new pair started with the same repaired code. We asked them to combine parallel arrows without losing the original relationships. Each arrow could carry up to 32 IDs. We didn't tell them which check to run.

## What happened

| Model | Indexed repairs | CALM repairs | Indexed follow-ups | CALM follow-ups |
| --- | --- | --- | --- | --- |
| Sonnet | 2/2 | 2/2 | 2/2 | 2/2 |
| Sol | 2/2 | 2/2 | 2/2 | 2/2 |

Every repair passed 28/28. Every follow-up kept those results and passed 11 more, including 32, 33 and 65 relationships. The old check assumed one ID per arrow. It rejected all eight correct answers on an example with parallel calls. We had to compare the IDs represented by each arrow, including their direction and type.

## What it doesn't show

This was a small service with one obvious rule. The Markdown had the same IDs and examples. We didn't measure whether agents could find a relevant rule in a large repository. One successor left no matching verification log. We checked its replies independently.

## Where to look

| File | What it is |
| --- | --- |
| [R1](layers-matched-repairs/jobs/R1) and [R2](layers-matched-repairs/jobs/R2) | One pair of assignments |
| [Repair results](layers-matched-repairs/R-results.json) | The 11 later cases don't count here |
| [Successor results](layers-matched-repairs/S-results.json) | The same 28 cases plus 11 new ones |
| [Diagnostics](layers-matched-repairs/diagnostics.json) | Differences outside the score |

The [study notes](layers-matched-repairs/README.md) describe `python3 verify.py`, which also checks the paired inputs. We replaced one private link in those notes with a link to test 25 and updated that file's checksum. The recorded answers and frozen inputs are unchanged.

---

[← Test 26](../26-relationship-meaning/README.md) · [All experiments](../../README.md) · [Test 28 →](../28-verification-profiles/README.md)
