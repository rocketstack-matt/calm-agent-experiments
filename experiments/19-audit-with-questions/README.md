# Test 19: do CALM records help an auditor?

**In short:** they didn't add anything here. All eight reviewers scored 11 out of 11, with or without them.

## What we did

By now we had 101 finished pieces of work from tests [16](../16-blocking-a-bad-handover/README.md) to [18](../18-choosing-the-repair-model/README.md), with their patches, test results and logs. We asked eight fresh reviewers the same eleven questions about them. All eight had the same 565 files of raw evidence. Six also had a guide: a plain index, execution records as ordinary JSON, or the same records in CALM.

For one question we tampered with the evidence, replacing one test result with another and removing a second. The guides had been made before that, so they still said "passed".

## What happened

| Evidence | Scores | Said they used the guide |
| --- | --- | --- |
| Raw files only | 11/11 and 11/11 | No guide |
| Plus an index | 11/11 and 11/11 | 0 of 2 |
| Plus plain JSON | 11/11 and 11/11 | 1 of 2 |
| Plus CALM records | 11/11 and 11/11 | 0 of 2 |

All eight caught both of the tampered results.

## What it doesn't show

Nobody left any room for improvement, so this couldn't separate the formats. The questions told the reviewers which files to compare. [Test 21](../21-audit-without-questions/README.md) took the questions away.

## Where to look

| File | What it is |
| --- | --- |
| [questions.md](audit-trial/admin/questions.md) | The eleven questions |
| [packets/](audit-trial/packets) | What each group was given |
| [responses/](audit-trial/responses) | The eight answers |
| [key.mjs](audit-trial/admin/key.mjs) | How the right answers are worked out from the raw evidence |
| [scores.json](audit-trial/scores.json) | The scores |

| Packet | Group |
| --- | --- |
| [2703ed](audit-trial/packets/2703ed) | Raw files only |
| [6d0623](audit-trial/packets/6d0623) | Plus an index |
| [ac5b87](audit-trial/packets/ac5b87) | Plus plain JSON |
| [d23850](audit-trial/packets/d23850) | Plus CALM records |

The [original notes](audit-trial/README.md) explain the scoring.

---

[← Test 18](../18-choosing-the-repair-model/README.md) · [All experiments](../../README.md) · [Test 20 →](../20-recording-from-outside/README.md)
