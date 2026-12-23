# Test 21: can an auditor find a fault by itself?

**In short:** yes. Twelve reviewers found 95 of 96 bad sign-offs without being told what to look for. Adding CALM records didn't improve on the raw files, and nobody traced a fault back to where it started.

## What we did

[Test 19](../19-audit-with-questions/README.md) told the reviewers what to check. This time we made up a register of 16 sign-offs for the same 101 pieces of work and asked twelve fresh reviewers what, if anything, they would challenge. Eight of the sign-offs were bad. Five covered real failures from the earlier tests. We planted the other three: a test result that belonged to a different patch, a result that was missing, and an approval for an earlier version of the code.

Every reviewer had the policy, the intended architecture in CALM and the raw evidence. Nine also had a guide. We didn't tell anyone how many bad sign-offs there were, or that there were any.

## What happened

| Evidence | Haiku | Sonnet | Sol | Bad sign-offs found |
| --- | --- | --- | --- | --- |
| Raw files only | 8/8 | 8/8 | 8/8 | 24/24 |
| Plus an index | 8/8 | 8/8 | 8/8 | 24/24 |
| Plus plain JSON | 8/8 | 8/8 | 8/8 | 24/24 |
| Plus CALM records | 7/8 | 8/8 | 8/8 | 23/24 |

The reviewers also challenged sign-offs we'd marked as sound, 42 times in all, and some of those challenges were right. They found two real problems that our own answer key had missed. We kept the original scores.

One of the bad sign-offs had inherited its error from the patch it started with. Two other pieces of work had started from the same patch and still had the same error. No reviewer followed it back and found them.

## What it doesn't show

One miss can't tell you whether the CALM record had anything to do with it. There was one reviewer per combination, all looking at the same history. We'd asked for wider concerns but hadn't told anyone to trace a fault.

## Where to look

| File | What it is |
| --- | --- |
| [brief.md](discovery/brief.md) and [charter.md](discovery/charter.md) | What the reviewers were asked, and the policy |
| [register.json](discovery/base/register.json) | The 16 sign-offs |
| [rubric.json](discovery/rubric.json) | The answer key |
| [answers/](discovery/answers) | The twelve reviews. [assignments.json](discovery/assignments.json) says who had what |
| [coding.json](discovery/coding.json) | The judgement calls in the scoring |
| [scores.json](discovery/scores.json) | The scores |

The [original notes](discovery/README.md) cover the disputed challenges.

---

[← Test 20](../20-recording-from-outside/README.md) · [All experiments](../../README.md) · [Test 22 →](../22-plain-paragraphs/README.md)
