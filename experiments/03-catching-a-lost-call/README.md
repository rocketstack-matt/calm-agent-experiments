# Test 3: can a check catch a lost call?

**In short:** yes, in both formats, once somebody has written down which calls must exist. The CALM schema on its own accepted every broken design.

## What we did

No agents this time. We took a sound record and broke it three ways: we removed two mandatory calls, removed one of them, and pointed one at the wrong place. Then we ran a checker for each format.

## What happened

| Change to the record | CALM pattern | Markdown check | CALM schema alone |
| --- | --- | --- | --- |
| Both calls removed | Caught | Caught | Accepted |
| One call removed | Caught | Caught | Accepted |
| A call redirected | Caught | Caught | Accepted |
| A sorting rule changed | Missed | Missed | Accepted |

A design with a missing call is still valid CALM. The sorting rule got past both checkers because in both formats it was a sentence.

## What it doesn't show

The Markdown check is one we wrote for our own table, and it only knows about two rows. Neither checker looks at the Java.

## Where to look

Tests 1, 2 and 3 share [`shared/transfer`](../../shared/transfer).

| File | What it is |
| --- | --- |
| [direct-store.pattern.json](../../shared/transfer/direct-store.pattern.json) | The CALM pattern that names the mandatory calls |
| [pattern.mjs](../../shared/transfer/pattern.mjs) | The Markdown check, and the changes we made to each record |
| [pattern-results.json](../../shared/transfer/pattern-results.json) | What each checker said |

---

[← Test 2](../02-better-record-better-code/README.md) · [All experiments](../../README.md) · [Test 4 →](../04-unusual-rule-handover/README.md)
