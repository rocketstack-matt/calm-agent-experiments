# Test 13: can agents move a feature across two products?

**In short:** given the design, 16 of 24 migrations met it and survived a follow-up fix. Given only a product brief, none of the six did, although four of them produced a working demo.

## What we did

CALM Hub can draw an architecture as a C4 diagram and as enterprise layers. The job was to bring both to Canvas, the visual editor in the VS Code extension, working offline on unsaved files. Everyone started from the [same commit](https://github.com/finos/architecture-as-code/commit/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef).

There's a quick way to do it, where Canvas reaches into Hub's private drawing code. The agreed design moves that code into a shared library instead. Six migrations had the product brief only, twelve had the design as indexed prose and twelve had it as CALM. Then a fresh agent got each finished migration with an unrelated bug to fix, and no reminder of the design.

## What happened

| What we measured | Indexed prose | CALM | Brief only |
| --- | --- | --- | --- |
| Both diagrams work | 8/12 | 8/12 | 4/6 |
| Met the design and survived the fix | 8/12 | 8/12 | 0/6 |
| Passed the full check | 2/12 | 3/12 | 0/6 |

The full check added things like a clean installation, local settings and packaging.

All 16 migrations that followed our design also copied something it had left out. If a shared file wasn't there when one experimental build ran, the build still reported success.

## What it doesn't show

The brief-only agents were never told the design, so it's no surprise they didn't meet it. The tie between formats needs care too. One model never met the design and the other two always did when they were guided, so the format had no room to make a difference. Each combination ran once. We were still writing some of the checks while the study ran.

## Where to look

`w01` to `w15` did the whole job in one go. `s01` to `s15` split it between three agents.

| File | What it is |
| --- | --- |
| [spec.json](canvas/inputs/whole/spec.json) | What everybody was asked for |
| [direction.md](canvas/inputs/whole/direction.md) and [target.architecture.json](canvas/inputs/whole/target.architecture.json) | The design as indexed prose and as CALM |
| [allocation.json](canvas/allocation.json) | Which agent got what |
| [w06.json](canvas/isolation/w06.json) and [w07.json](canvas/isolation/w07.json) | Two migrations that both demoed. Only `w07` still built without Hub's source |
| [patches/](canvas/patches) | Every submission |
| [report.json](canvas/report.json) | The scores |

The [original notes](canvas/README.md) go through every measurement.

---

[← Test 12](../12-review-skill/README.md) · [All experiments](../../README.md) · [Test 14 →](../14-automated-checks/README.md)
