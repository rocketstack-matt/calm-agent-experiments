# Test 5: what do passing tests miss?

**In short:** all twelve patches passed all 105 checks. Eight of them silently dropped a flag for a kind of client that nobody had tested.

## What we did

Twelve agents got the same half-finished patch. Six of them also got an extra rule about clients that read a list a page at a time. The comparison we'd planned found nothing: with the rule or without it, no client that reads by page lost the archived marker.

Then we tried something we hadn't planned, a client that reads the whole list in one go. Afterwards we showed two of the patches to eighteen reviewers, some with a written rule that covered both kinds of client and some without.

## What happened

| | With the extra rule | Without it |
| --- | --- | --- |
| Passed all 105 checks | 6/6 | 6/6 |
| Lost the marker for the whole-list client | 3/6 | 5/6 |

| Reviewers | Flagged the faulty patch |
| --- | --- |
| Had the rule in writing | 9/9 |
| Didn't have it | 0/9 clearly, though three noticed a difference |

## What it doesn't show

The whole-list client was an afterthought, and each combination ran once, so this can't tell you whether the extra rule helped. We chose the two patches for review because we already knew they differed.

## Where to look

The patches and the reviews were separate pieces of work, so they're in two places.

| File | What it is |
| --- | --- |
| [d18/allocation.json](../../shared/earlier/lab/d18/allocation.json) | Which agent got which rules |
| [d18/with.md](../../shared/earlier/lab/d18/with.md) and [d18/without.md](../../shared/earlier/lab/d18/without.md) | The guidance with and without the extra rule |
| [d18/NextUnpaged.java](../../shared/earlier/lab/d18/NextUnpaged.java) | The client that lost the marker |
| [d18/callers.json](../../shared/earlier/lab/d18/callers.json) | What happened to each client with each patch |
| [review-inputs.json](../../shared/changed-files/lab/blind/review-inputs.json) | What the eighteen reviewers saw |
| [review-scores.json](../../shared/changed-files/lab/blind/review-scores.json) | What they said, and how we scored it |

The original notes are in two parts, for [the patches](../../shared/earlier/lab/d18/README.md) and for [the reviews](../../shared/changed-files/lab/blind/README.md#3-did-a-rule-change-what-a-reviewer-caught). They call the extra rule D18.

---

[← Test 4](../04-unusual-rule-handover/README.md) · [All experiments](../../README.md) · [Test 6 →](../06-finding-the-rule/README.md)
