# Test 12: does a review skill catch more mistakes?

**In short:** it didn't here. Reviewers found all 15 faults with the skill, and all 15 without it.

## What we did

We wrote a short skill for reviewing changes against an architecture. Six reviewers used it and six didn't, two from each of three models in each half. Each reviewer worked through six cases with the same CALM documents and code.

## What happened

| | Without the skill | With the skill |
| --- | --- | --- |
| Faults found | 15/15 | 15/15 |
| Complete explanations | 33/36 | 35/36 |

The gain in explanations is two answers. They mostly left out which other paths were still working.

## What it doesn't show

We wrote the skill after seeing the first group's reviews, so even that small gain is flattering. We scored the answers by hand. The six cases in a batch are related, so these aren't 72 independent trials.

## Where to look

| File | What it is |
| --- | --- |
| [SKILL.md](peer/reviewing-calm/SKILL.md) | The skill |
| [step/BRIEF.md](peer/step/BRIEF.md) and [audit/BRIEF.md](peer/audit/BRIEF.md) | The questions |
| [rubric.json](peer/rubric.json) | What counted as a complete answer |
| [reviews.json](peer/reviews.json) | Extracts from the reviews, and the reasons for each score |

The [original notes](peer/README.md) list the two runs we excluded and repeated.

---

[← Test 11](../11-rename-split-remove/README.md) · [All experiments](../../README.md) · [Test 13 →](../13-canvas-migration/README.md)
