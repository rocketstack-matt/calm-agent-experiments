# Test 25: can another agent build on the repair?

**In short:** Four of six repairs were good enough to hand over. All four successors passed 59/59 checks for the next feature. Two still drew a relationship backwards.

## What we did

We gave each [test 24](../24-extension-framework/README.md) submission one repair round. Each successor inherited its own repaired code and the same platform prerequisites. This time the job was to add diagram lenses, different ways of looking at the same architecture. We checked that the original extension still worked as well.

## What happened

| Model | Repairs that progressed | What the next agent delivered |
| --- | --- | --- |
| Haiku | 0/2 | Neither diagnostic follow-up produced a working provider |
| Sonnet | 2/2 | Both passed 59/59 and got the direction right in the extra check |
| Sol | 2/2 | Both passed 59/59 and reversed who served whom in the extra check |

All six repaired submissions built and passed the selected repository tests. Two still lacked the browser journey. I needed to run the extension to decide what I could hand over. [Test 26](../26-relationship-meaning/README.md) looks more closely at the same four working providers.

## What it doesn't show

We had one history per model and guide. I wouldn't count a follow-up on an incomplete framework as an independent attempt at lenses. The original handover checks also missed a limit on the size of a number one store would accept.

## Where to look

| File | What it is |
| --- | --- |
| [Repair feedback](extensions-repair-and-lenses/repair) | What the agents were asked to fix |
| [Results](extensions-repair-and-lenses/summary.json) | Repairs, handovers and the extra checks |
| [Lens observations](extensions-repair-and-lenses/scores/secondA/results/lenses.json) | 59 matches on A |
| [Extra examples](extensions-repair-and-lenses/scores/secondA/results/semantics.json) | The missed reversal |

The [original notes](extensions-repair-and-lenses/README.md) give the patch order and `python3 verify.py` checks the links between the builds. The nested archive is the same test 24 evidence.

---

[← Test 24](../24-extension-framework/README.md) · [All experiments](../../README.md) · [Test 26 →](../26-relationship-meaning/README.md)
