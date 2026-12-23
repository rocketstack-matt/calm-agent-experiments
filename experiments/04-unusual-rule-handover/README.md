# Test 4: does an unusual rule survive a handover?

**In short:** it does if somebody writes it down. All 15 pairs of agents that were given two odd exceptions kept them. All three pairs that weren't got them wrong, in the same way.

## What we did

We replayed two real changes to CALM Hub: [hiding archived records from the agent interface](https://github.com/finos/architecture-as-code/commit/9f50e0fbd92532780dd593179dae2d378470b403), and then [marking them when a user asks to see them](https://github.com/finos/architecture-as-code/commit/5d48f10049f9ea59766d2055c34c142219f5c580). Eighteen pairs of agents worked on the whole repository. The second agent in each pair inherited the first one's code and nothing else.

The merged change has two exceptions that nobody could work out from the task: two kinds of list must not carry the archived marker. Fifteen of the pairs were told about them, as prose or as CALM. Some of those pairs could also look rules up or run a checker.

## What happened

| What the pair had | Kept both exceptions |
| --- | --- |
| The exceptions in writing | 15/15 |
| The repository and its normal guides | 0/3 |

## What it doesn't show

This is a result about writing exceptions down. It says nothing about format, because the guided pairs were told something the others weren't. We also wrote the rules with hindsight, after the real changes had merged.

## Where to look

The files are in [`shared/earlier/lab/field`](../../shared/earlier/lab/field). They stay there because their scripts need the folders beside them.

| File | What it is |
| --- | --- |
| [r2.md](../../shared/earlier/lab/field/r2.md) and [r2.architecture.json](../../shared/earlier/lab/field/r2.architecture.json) | The guidance for the second change, in both formats |
| [setup.mjs](../../shared/earlier/lab/field/setup.mjs) | Which pair got what |
| `tNN-r1.patch` and `tNN-r2.patch`, such as [t01-r2.patch](../../shared/earlier/lab/field/t01-r2.patch) | What each pair wrote. The second patch already contains the first |
| [probe.mjs](../../shared/earlier/lab/field/probe.mjs) | The checks we ran against a real server |
| [report.json](../../shared/earlier/lab/field/report.json) | The results |

The [original notes](../../shared/earlier/lab/field/README.md) cover the later checks and the full replay.

---

[← Test 3](../03-catching-a-lost-call/README.md) · [All experiments](../../README.md) · [Test 5 →](../05-what-passing-tests-miss/README.md)
