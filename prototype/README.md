# Prototype: writing down what a change is meant to do

This isn't one of the experiments. It's a worked example of an idea that came out of them.

A target architecture tells you where a system is going to end up. It doesn't say which step you're on, what that step may touch, or what has to be left alone. Here a CALM decorator describes one step: what it should change, what it should preserve, and how we'll know it's done. A small local program then decides whether work can start, whether it's ready for review and whether a release can be recorded.

The approvals, deployments and dates are all made up. The decorator isn't part of CALM, and nothing here deploys anything.

## Where to look

| File | What it is |
| --- | --- |
| [spec.json](intent-lab/spec.json) and [ticket.json](intent-lab/ticket.json) | The outcome somebody wants, and the one step chosen from it |
| [first.timeline.json](intent-lab/first.timeline.json) and [later.timeline.json](intent-lab/later.timeline.json) | The plan at two points in time |
| [partial.json](intent-lab/partial.json) and [passing.json](intent-lab/passing.json) | Two attempts at the same design, one unfinished |
| [receipt.json](intent-lab/receipt.json) | The made-up record of a release |
| [report.json](intent-lab/report.json) | The 27 decisions it checks |

The [original notes](intent-lab/README.md) walk through one order from start to finish and show how to run it.

[All the experiments](../README.md)
