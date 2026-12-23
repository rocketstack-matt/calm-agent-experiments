# Test 20: can we record the work from outside the agent?

**In short:** partly. A recorder outside the agent captured what changed and what the tests said. It couldn't say which model did the work, what it cost or who approved it.

## What we did

An agent fixed the way labels wrap in a diagram. A separate recorder watched its working folder while it worked, and then wrote an execution record as a CALM decorator. We rebuilt the versions from before and after to see whether we got the same results.

## What happened

The recorder saw two files change in 93 seconds. The label checks went from 5 out of 12 to 12 out of 12, and rebuilding both versions separately gave the same results.

We also stored a record in CALM Hub that contradicted itself, marked as passed with a failed check inside it. Hub accepted it. Our own draft rules rejected it, but Hub doesn't run them.

A later look at the same fix found that it does far more work on very long labels. Each time the label doubled in length, the work went up about four times. None of the twelve label checks covers that.

## What it doesn't show

This is one small fix. The recorder looks four times a second, so it can miss a change that is made and undone in between. The record isn't signed, so it can't prove who made it.

## Where to look

| File | What it is |
| --- | --- |
| [canvas-live.decorator.json](live/canvas-live.decorator.json) | The execution record |
| [delta.patch](live/delta.patch) | The fix itself |
| [events.jsonl](live/events.jsonl) | What the recorder saw, in order |
| [before.json](live/before.json) and [after.json](live/after.json) | The separate rebuilds |
| [challenge/](live/challenge) | The checks we ran on each rebuild |
| [length-result.json](length/length-result.json) | The later check on long labels |

The [original notes](live/README.md) explain how the record is put together.

---

[← Test 19](../19-audit-with-questions/README.md) · [All experiments](../../README.md) · [Test 21 →](../21-audit-without-questions/README.md)
