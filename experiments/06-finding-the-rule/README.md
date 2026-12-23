# Test 6: can an agent find the rule from a change?

**In short:** mostly, if it can see the actual change. A list of file paths isn't enough.

## What we did

In practice nobody hands an agent the rule it needs. So we gave three models a change to CALM Hub and a set of numbered decisions, and asked which decisions applied. There were 12 relevant changes and one unrelated one. The models made 48 requests in all, without tools.

## What happened

| What the model had | Found every rule it needed |
| --- | --- |
| File paths and plain notes | 24/36 |
| The full change and the same plain notes | 34/36 |
| The full change and indexed prose | 35/36 |
| The full change and CALM | 30/36 |

One Java file in Hub serves two features with different rules, which is why a path can mislead. All six CALM misses were Haiku running out of output tokens. When we repeated its requests with a bigger allowance, it scored 12/12 with CALM.

## What it doesn't show

We decided which rules counted as needed, knowing the history. Another reviewer could defend a different list. Most of the changes come from one feature, and the plain notes were short.

## Where to look

The files are in [`shared/changed-files/lab/blind`](../../shared/changed-files/lab/blind).

| File | What it is |
| --- | --- |
| [cases.json](../../shared/changed-files/lab/blind/cases.json) | The changes, and the rules we expected for each |
| [notes.md](../../shared/changed-files/lab/blind/notes.md), [hub.md](../../shared/changed-files/lab/blind/hub.md) and [hub.architecture.json](../../shared/changed-files/lab/blind/hub.architecture.json) | The same decisions as plain notes, indexed prose and CALM |
| [answers.json](../../shared/changed-files/lab/blind/answers.json) | What the models chose |
| [repeat.json](../../shared/changed-files/lab/blind/repeat.json) | Haiku again, with the bigger allowance |
| [results.json](../../shared/changed-files/lab/blind/results.json) | The scores |

The [original notes](../../shared/changed-files/lab/blind/README.md) also cover a prototype that picks rules without a model.

---

[← Test 5](../05-what-passing-tests-miss/README.md) · [All experiments](../../README.md) · [Test 7 →](../07-shortening-the-context/README.md)
