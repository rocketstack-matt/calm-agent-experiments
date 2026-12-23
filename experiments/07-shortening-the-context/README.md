# Test 7: can a tool shorten what an agent reads?

**In short:** a little, and not safely. The prototype found every rule that was needed for 11 of 17 past commits, and its output was only 7% smaller than printing all the rules every time.

## What we did

We built a prototype command, `calm context --diff`. It follows the calls in a CALM model to suggest which decisions apply to a change. No agents wrote code here. We ran it on 20 past commits, 17 of which needed at least one decision, and on 12 new single edits.

## What happened

| How it chose the rules | Found everything for |
| --- | --- |
| Matching file paths | 2/17 commits |
| Also reading the Java methods | 6/17 commits |
| Also following CALM's links back to callers | 11/17 commits |

I'd use it to suggest where to look, never to decide what an agent can ignore.

## What it doesn't show

Two agents judged which rules each commit needed, and they agreed exactly on 8 of the 20. We counted a rule if either of them asked for it. No maintainer checked that list. The command isn't part of the released CALM tools.

## Where to look

| File | What it is |
| --- | --- |
| [hub.architecture.json](context/lab/context/hub.architecture.json) | The CALM model the command reads |
| [hub.decorator.json](context/lab/context/hub.decorator.json) | The mapping from the model to the Java files |
| [context.mjs](context/lab/context/context.mjs) | The command itself |
| [commits.txt](context/lab/context/commits.txt) | The 20 past commits |
| [report.json](context/lab/context/report.json) | The results |

The [original notes](context/lab/context/README.md) show how to try the command on a real change.

---

[← Test 6](../06-finding-the-rule/README.md) · [All experiments](../../README.md) · [Test 8 →](../08-valid-design-wrong-time/README.md)
