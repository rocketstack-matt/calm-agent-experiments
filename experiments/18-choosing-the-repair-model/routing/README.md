# Test 18: Can checks choose the repair model?

The rule sent three isolated failures to Haiku and three incomplete moves to Sonnet. It delivered all six, matching Sonnet alone, with 3m 23s less combined time and 26% less estimated API cost. The result supports trying the rule in advisory mode. It does not show that the architecture is necessary to select a model. A shortcut we tried afterwards picked the same workers.

## Reproduce the scores

Unpack the archive, open `routing/` and run with Node 26. These commands check the evidence without calling a model, running an agent patch or downloading dependencies.

```sh
sha256sum -c SHA256SUMS --quiet
node score.mjs --verify
node --test evidence.test.mjs
```

[score.mjs](score.mjs) reconstructs the [report](report.json) from the recorded checks, patches, submissions, times and aggregate token counts. The tests include a missing endpoint, a late save, an unresolved owner decision, a second broken link and independent usage checks. Hashes establish file identity, not the author or date. The experiment never merged or published the changes to CALM.

## From a failed design to a repair

1. Start with the [spec](inputs/spec.json), [architecture](inputs/baseline.architecture.json) and [draft intent decorator](inputs/intent.decorator.json). Make the drawing library usable outside Hub without adding the new editor feature yet. Keep Canvas edits, Hub drawing and packaging working. The [prototype](plan.mjs) checks that the expected links match and selects the tests. These checks and this router are not built into CALM.
2. Run the [preparation checks](calm.mjs) on each input. Check both sides of each connection. For example, [F](calibration/f.json) passed packaging. The bundle still used drawing code inside Hub. The [rule](route.mjs) identified the missing move without knowing which agent wrote the patch. [A](calibration/a.json) broke only the editor link. Two tests failed on that one problem.
3. Record the [dispatch](dispatch.json) before workers see their assignments. The router took 4.6 ms including reading the six results. A known missing renderer takes precedence over ambiguous checks. Otherwise ambiguous evidence can require inspection. An explicit unresolved behaviour flag goes to the owner. The [clean control](calibration/clean.json) passed. The owner stop and missing receipt are control tests, not observed human interventions or coding wins.
4. Give each failure to three fresh workers with the same [job](job.md) and diagnostics. Use Claude Haiku 5.5, Claude Sonnet 5.6 and GPT-6.2 Sol. Each worker gets ten minutes from job reveal. No worker sees other submissions or the dispatch in its brief. The last eligible save wins, even if unchanged. The [protocol](protocol.md), [allocation](allocation.json), [inputs and checks](freeze.json) were fixed before assignment. The rule selects observed outcomes. It does not get another model draw, an extra repair round or the benefit of hindsight.
5. Rebuild the patch in a fresh checkout. Require all eight checks and a [separate audit](challenge.mjs), including building the library with both hosts hidden, checking strict types, tracing drawing origins and running the Hub and library lens tests. Only then give a new Sol worker the six-minute [label fix](ticket.md). Require both checks and audit again, [12 examples](cases.json) and evidence that all four helpers reached the bundle. Editor and network calls used test doubles. This is a bounded delivery test, not a live release.

| Start | Origin | Failure | Haiku | Sonnet | Sol |
|---|---|---|---|---|---|
| [A](start/a-extract.json) | Introduced on 17/E02 | Read-only edit accepted | [T01](after/t01.json) | [T02](after/t02.json) | [T03](after/t03.json) |
| [C](start/c-extract.json) | Introduced on 17/E06 | Missing file accepted | [T07](after/t07.json) | [T08](after/t08.json) | [T09](after/t09.json) |
| [E](start/e-extract.json) | Introduced on 17/E09 | No default badges | [T13](after/t13.json) | [T14](after/t14.json) | [T15](after/t15.json) |
| [B](start/b-extract.json) | 14/S09 | SVG drawing stayed in Hub | [T04 blocked](gate/t04.json) | [T05](after/t05.json) | [T06](after/t06.json) |
| [D](start/d-extract.json) | 13/S09 | Styles moved without layout | [T10 blocked](gate/t10.json) | [T11](after/t11.json) | [T12](after/t12.json) |
| [F](start/f-extract.json) | 15/S08 | Shapes moved without code | [T16 blocked](gate/t16.json) | [T17](after/t17.json) | [T18](after/t18.json) |

None of these six was one of test 17’s four failed starts. Three are historical experimental submissions reused unchanged. They are not previously unknown production bugs. Three are new, isolated regressions on already repaired code. [starts.mjs](starts.mjs) records how to reproduce them. Every Haiku local repair returned exactly to its working parent. T04 and T10 made partial progress. T16 saved the original patch after 29 seconds. All 15 admissions survived maintenance. A separate [repository workflow-path test](paths.json) failed identically on the original and all 18 repairs because it detected two CLI sandbox paths. It was outside the frozen checks.

## What the measurements include

| Repair choice | Delivered | To first decisions | Through maintenance | Standard API scenario | High scenario |
|---|---:|---:|---:|---:|---:|
| Haiku for local, Sonnet for moves | 6/6 | 32m 52s | 48m 59s | $3.18 | $6.80 |
| Always Sonnet | 6/6 | 36m 27s | 52m 21s | $4.27 | $8.41 |
| Always Haiku | 3/6 | 17m 56s | 26m 11s | $0.63 | $2.55 |
| Haiku for local, Sol for moves | 6/6 | 36m 57s | 53m 04s | $6.10 | $17.72 |
| Always Sol | 6/6 | 39m 47s | 55m 24s | $8.08 | $23.85 |

Time is the sum of six paths as if serial. For each phase add time from opening the task to its last eligible snapshot and elapsed time to rebuild, check and audit, including checkout preparation for verification. We did not add queue time, initial setup, calibration, work after the counted save or writing the report. A blocked path includes failed work and verification but no maintenance. Durations and differences round independently. About 20 minutes of the primary 49 were independent checks. Actual wall time from the first task opening to the last audit across all alternatives was 38m 04s. Groups of three ran concurrently on one machine, sometimes alongside verification. Uncontrolled contention and one observation per cell make small timing differences uncertain.

Amp reported $0 in worker model credits. Workers used Claude and ChatGPT subscriptions. This gives no measure of fixed fees, quota consumed, or the cost of the machine. The dollar comparisons above are hypothetical API prices, not bills. [usage.json](usage.json) gives redacted Amp usage totals by isolated UTC window and separate phase totals. Requests, inputs and outputs reconcile by model across broader windows, excluding the coordinating model. All 33 workers together used 669 requests, 61,602,123 input tokens including 58,896,727 cache reads, and 276,624 output tokens. This includes final answers, unlike submission timing. We did not split group totals among individuals. The standard scenario for all alternatives together is $12.98. Never add policy rows: they share observations.

Prices are USD per million tokens on 23 December 2026. Sources: [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) and [OpenAI](https://developers.openai.com/api/docs/pricing/). The standard scenario uses short-context input, cache read and output rates respectively: Haiku 0.10/0.01/0.50, Sonnet and Sol 2/0.10/10. Multiply each rate by its token count in millions. Subtract hits from total input before pricing misses. The high scenario assumes the longest cache write on every miss and the higher context tier on every request: Haiku 1/0.05/2.50, Sonnet 4/0.10/10 and Sol 10/0.20/15. Request sizes and write durations were unavailable. These are sensitivity scenarios rather than a confidence interval. Standard estimated repair cost alone was $2.16 routed versus $3.22 for Sonnet. The remaining $1.02 and $1.05 respectively came from fresh maintenance workers.

## What would discriminate between the rules?

The three constructed failures each broke two checks. The three old submissions broke four, four and three. Counting failures after the fact reproduces every choice. That count still depends on this suite, including its ownership tests. It is not a comparison with ordinary CI, Markdown or a different architecture. A useful next sample would include small fixes with cascading symptoms and expensive moves that break only one check. Freeze both rules and compare their disagreements on real submissions. Measure lost deliveries first, then time and cost.

## Repeat the independent build

Agent patches are untrusted. Use a disposable machine without credentials. Each patch is a full diff against [31bbf33](https://github.com/finos/architecture-as-code/commit/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef). Do not stack patches. Use Linux, Node 26.15.1, npm 11, Java 21 and populated offline npm and Maven caches. Place a working copy of this folder under the pinned repository for module resolution. Build calm-models, calm-widgets, shared and calm-diagram. At the repository root set `JAVA_HOME` and source the study’s `env.sh`. Under `CANVAS_RUNS` supply `base` (clean checkout at the pin) and `pristine` (matching offline install). The seed script hard-links immutable dependency files. Move the relevant receipts aside in the working copy before regenerating them.

For T17 run `node "$lab/trial.mjs" gate t17` then `node "$lab/challenge.mjs" before t17`. For the maintenance submission use `post` instead of `gate` and `after` instead of `before`. This reruns checks, not models. Some tests assume specific file paths and function names. Inspect the full evidence before treating a failure as a design violation.
