# Test 26: did the arrows mean the right thing?

**In short:** All 64 replies were valid. Only 30 matched the intended meaning. We checked the same four providers as [test 25](../25-repair-and-handover/README.md), without asking an agent to change anything.

## What we did

If a shop calls a stock service, the stock service serves the shop. The two arrows point in opposite directions. A schema can tell me that an arrow joins two nodes. I also want to know that it joins the right ones, in the right order, and still identifies the original relationship.

We sent 16 examples to each packaged Layers provider. We compared its reply with the expected type, endpoints and identities, using [the original implementation](https://github.com/finos/architecture-as-code/blob/47b21ce1b7119a572396269a71bca2251fcd7bf8/calm-hub-extensions/ea-layers/src/lens.ts#L182-L205) to check the examples.

## What happened

| Provider | Specification | Specification and CALM |
| --- | --- | --- |
| Sonnet | E: 13/16 | C: 13/16 |
| Sol | A: 2/16 | F: 2/16 |

Historical Hub matched 16/16. Both Sonnet implementations had trouble with a data asset as the source. Both Sol implementations kept the direction of the call for a Serving arrow. Both guides had left room for the same mistake.

## What it doesn't show

Several examples exercise one rule. These aren't 64 independent faults or 64 new coding trials. We called the providers directly, so this tells us nothing new about Hub permissions or what the browser drew.

## Where to look

| File | What it is |
| --- | --- |
| [Control](lens-policy/hub.architecture.json) | Where the rule belongs in the architecture |
| [Examples](lens-policy/layers.spec.json) | The inputs and expected arrows |
| [Recorded replies](lens-policy/results) | The graphs each provider returned |
| [Comparison](lens-policy/compare.html) | Download and open offline for three worked examples |

The [original notes](lens-policy/README.md) explain how `node replay.mjs` checks the examples and the saved control evaluations.

---

[← Test 25](../25-repair-and-handover/README.md) · [All experiments](../../README.md) · [Test 27 →](../27-matched-repairs/README.md)
