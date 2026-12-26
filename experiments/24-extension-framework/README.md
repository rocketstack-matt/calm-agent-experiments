# Test 24: does adding CALM to a detailed specification help?

**In short:** The main journey worked in 2/3 submissions with the specification alone and 2/3 with CALM. We couldn't sign off any of the six. We found faults in five and still had gaps in what we'd checked on the sixth.

## What we did

In [test 23](../23-two-hundred-changes/README.md) agents kept a record. This time I wanted them to use a design to make a large change. We went back to [Hub before extensions](https://github.com/finos/architecture-as-code/tree/f5898a249c8a0b056a25ba511c8974a4a65684da) and asked each agent to add a way of plugging in new functionality without building it into Hub.

All six agents got the same 23 behaviour cases. One of each pair also got the architecture before and after, a change intent describing the step, a guide, a source map and a command that pulled the relevant parts together. We tried the same queue extension from the browser, command line, REST API and Model Context Protocol (MCP), then checked who handled the requests and what survived a restart.

## What happened

| Model | Specification | Specification and CALM |
| --- | --- | --- |
| Haiku | D: no dispatch | B: no browser journey |
| Sonnet | E: passed the checks we completed | C: both stores refused a 34-digit integer |
| Sol | A: MongoDB refused the integer and changed a nested object | F: MongoDB refused the integer but kept the object |

Both Sonnet and both Sol submissions completed the main journey. If we'd stopped at the browser, we'd have missed what happened to the data.

## What it doesn't show

We ran each combination once on CALM's own code. The specification already said to share policy across callers. The comparison tests the whole guidance package, so it can't isolate a benefit from JSON, the guide or the tool.

## Where to look

| File | What it is |
| --- | --- |
| [Protocol](wave-one-comparison/protocol.md) | The acceptance rule and limits on isolation |
| [Spec](wave-one-comparison/spec) and [CALM](wave-one-comparison/calm) | The two assignments |
| [Results](wave-one-comparison/summary.json) | A to F and the historical comparison |
| [Sol's storage results](wave-one-comparison/scores/A/results/stores.json) | What came back from each store |

The [original notes](wave-one-comparison/README.md) explain how to run `python3 verify_comparison.py` for the wider checks. The repository check rescores the main journey and shared call limit.

---

[← Test 23](../23-two-hundred-changes/README.md) · [All experiments](../../README.md) · [Test 25 →](../25-repair-and-handover/README.md)
