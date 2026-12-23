# Test 16: does blocking a bad handover help?

**In short:** it stopped known failures from travelling. It didn't get more work delivered, which was 9 out of 12 either way.

## What we did

In [test 15](../15-stronger-checks/README.md) the checks caught two bad handovers and they went through anyway. So here we compared advice with a rule. We took four first-step patches from that test, three broken and one sound, and gave each to three models under both policies. With advice, the next agent always got the code. With a mandatory check, only code that passed went through.

## What happened

| | Advice | Mandatory |
| --- | --- | --- |
| Broken patches repaired | 6/9 | 7/9 |
| Known failures passed to the next agent | 3 | 0 |
| Working result at the end | 9/12 | 9/12 |

Blocking a patch didn't make the agent that had failed to fix it any better at fixing it.

## What it doesn't show

We chose the four patches because we knew what was wrong with them, so they say nothing about how often a handover goes bad. Each combination ran once.

A later check found something both policies had missed. Three of the patches that passed had stopped promising Hub the type of data it expected. [Test 17](../17-retry-or-change-model/README.md) uses stricter checks because of that.

## Where to look

| File | What it is |
| --- | --- |
| [advisory.md](repair/advisory.md) and [mandatory.md](repair/mandatory.md) | The two policies, as the agents saw them |
| [start/](repair/start) | The four patches everyone started from |
| [r02.json](repair/gate/r02.json) and [r01.json](repair/gate/r01.json) | The same bad patch, passed on under one policy and stopped under the other |
| [host/](repair/host) | The later check on Hub's types |
| [report.json](repair/report.json) | The scores |

The [original notes](repair/README.md) follow one handover from start to finish.

---

[← Test 15](../15-stronger-checks/README.md) · [All experiments](../../README.md) · [Test 17 →](../17-retry-or-change-model/README.md)
