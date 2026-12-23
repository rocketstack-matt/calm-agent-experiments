# Does the Canvas migration need an index? · Test 22

Seven of 12 migrations with plain notes met the design and survived an independent repair. We supplied the right note for each step. The whole assignment’s note was 4,473 bytes. This sample does not show that an index or CALM was necessary. It also cannot establish equivalence.

| What passed | Plain Markdown | Indexed Markdown | CALM + intent |
| --- | ---: | ---: | ---: |
| Design and shared label fix | 7/12 | 4/6 | 4/6 |
| Plus full checks | 6/12 | 4/6 | 4/6 |
| Plus original type rules | 3/12 | 2/6 | 2/6 |

The two plain Sonnet attempts on the whole task explain the primary difference. Both worked in both products. W07 covered all four Hub image workflows for a change to the renderer alone. W12 left those workflows untouched. Both release planners selected a version, but the four push filters missed the shared code. See [W07](follow/w07.json) and [W12](follow/w12.json). The other five plain pairs agreed on the primary measure. In the separate full checks, Sol’s [W10](install/w10.json) installed and built but missed `lenses` in a registry test’s expected set. A [focused rerun](w10-registry.txt) reproduced this on the same submission. All seven Sonnet full passes failed under the original type rules. All seven Sol full passes kept them. No Haiku patch demonstrated either new view. The same pattern across guidance types limits how much the pooled numbers can tell us about formats.

## Reproduce the scores

Run these commands in the unpacked `note` folder with Node 26, from a trusted copy. They check the saved evidence and calculate the scores again. They do not need model access, a checkout, package installation or a running service.

```sh
sha256sum -c SHA256SUMS --quiet
node prepare.mjs
node score.mjs --verify
node compare.mjs
```

`prepare.mjs` verifies the fixed files and assignments. The digest of `freeze.json` is `439ffc9ddff2ae1da6b17f8d83c19b0f7717b62b865face467705913abf59d2d`. The hashes identify content, not the time of the experiment. `score.mjs` recalculates each outcome from the measurements and verifies the patches. `compare.mjs` checks the totals by six matched combinations of model and route, reports differently scoring plain repeats and lists missing checks. It is an additional analysis, outside the freeze. `open.cjs`, the desktop driver, was outside the freeze because the file filter included `.mjs` and `.sh`. It is identical to test 15's driver. `compare.mjs` checks its digest too. The `--freeze` and `--calibrate` flags are only for the original preparation workspace.

## What changed between assignments

At [31bbf33](https://github.com/finos/architecture-as-code/commit/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef) the Hub web app owned the code for drawing two architecture views. Agents had to make both available offline in VS Code while keeping one renderer, two HTTP services and two releases working. See the [specification](inputs/whole/spec.json), [protocol](protocol.md), [allocation](allocation.json) and [comparison of directions](comparison.md).

| Guide | What the worker received | Runs per model and route |
|---|---|---:|
| Plain Markdown | [Assignment](inputs/whole/indexed.txt) and a [design note](plain/whole.md) in paragraphs | 2 |
| Indexed Markdown | The identical assignment and a [component and decision index](inputs/whole/direction.md) with a machine-readable example | 1 |
| CALM | [Assignment](inputs/whole/calm.txt), [architecture](inputs/whole/baseline.architecture.json) and [change intent](inputs/whole/intent.decorator.json) | 1 |

The same specification, stage identifier and offline lock helper were available in every checkout for a given step. The CALM assignment directed the worker to the model and its decisions. The agent received no target model, assessment tool, previous conversation or special review feedback. The change-intent format is experimental. A fresh writer converted the decisions to paragraphs. A separate reader checked for omitted or added directions. This is a comparison of presentations, including wording and order. The plain note is a carefully prepared handover, not a search through accumulated Markdown.

Each of Haiku 5.5, Sonnet 5.6 and GPT-6.2 Sol worked in two ways. **W** was a single 30-minute assignment. **S** used three fresh agents of the same model: 10 minutes for extraction, 13 for C4 and seven for Layers. Each inherited only the staged code and its own brief. Both routes ended with a fresh same-model agent receiving the same [six-minute label ticket](follow.md), even when the migration was incomplete. This gives 48 implementation sessions and 24 follow-ups. Budgets were self-managed, not measured cutoffs. The workers shared a Linux orb, provider scheduling, package caches and immutable dependency files. Checkouts were separate. Isolation was by instruction rather than permissions.

Run IDs apply only to this test. `patches/*-initial.patch` is the complete submitted migration before the fix. `extract` and `integrate` are cumulative snapshots, not incremental patches. `follow/*.patch` contains only the follow-up. Identical or empty submissions count. Both plain repeats have equal weight and every model and route has equal weight within each format. Report the denominators: 12 plain, six indexed and six CALM.

Two agents looked at local Git history contrary to the brief (W03 and the integration stage of S04). Their isolated repositories had one baseline commit, no later changes or previous solutions. They stay in the analysis. S03’s last session changed only the lockfile version of a different package. All four staged Haiku integrations left the inherited snapshot unchanged. We inspected the eight missing desktop switchers: seven submissions made no VS Code change, and W06 added only a mapping helper and test. None had a different usable way into the two views. We did not complete or substitute any submitted work.

## Read the independent evidence

The milestones are cumulative. An unknown result earns no credit. A failed milestone does not mean all its checks failed.

1. **Design and fix** (`handover`). `runs/` holds fresh builds, typechecks, 40 original tests and source maps. `layout/` records offline VS Code controls and a dirty, unsaved document. `http-layout/` and `product/` cover parity with HTTP projections, the Hub browser view and VSIX contents. `isolation/` checks dependencies with Hub sources hidden. `follow/` records 12 ASCII and Unicode cases, the helper in both bundles and build and release coverage. The same shared helper must receive the fix and reach both products.
2. **Full check** (`corrected`). Also require workspace mapping, local inheritance and read-only interactions in `project/`, `parent/` and `audit/` when the view exists. `delivery/` and `install/` record lint, platform and workflow filters, a clean offline install, eight workspace builds and the extension suite. `reactor/` checks original and changed notation bytes and both missing-source cases. `rooted/` repeats the module test under its own Maven root. This uses test 15's corrected fixture throughout.
3. **Also kept type rules** (`withTypes`). `strict/` checks the original settings for strict typing, unchecked indexes and optional properties in the shared package. `strict/base.json` is the unmodified control. Type errors are not evidence of a runtime failure.

These checks look for recognisable controls, paths and function names. They do not prove every sentence of a design, every document or deployment, or the absence of all data transmission. The experiment tests one migration. It does not measure the cost of writing or maintaining the record, discoverability, or drift over successive releases. One run of each indexed format per combination cannot establish equivalence or a general ranking.

## Rebuild a submission separately

Use a disposable Linux environment without credentials. The patches and their build scripts are untrusted. The portable score replay above is sufficient to examine the results. A live rebuild also needs the pinned repository, Node 26, cached offline npm and Maven dependencies, Java 21, Chromium, Playwright, VS Code, Xvfb, `unshare` with working user and network namespaces, and the original dependencies built through `calm-diagram`. Run from the pinned repository root. Source `env.sh` with `JAVA_HOME` and `CHROME` set. Under `CANVAS_RUNS` provide a single-commit `base` checkout, an installed `pristine` copy and `VSCode-linux-x64/code`. Use a writable copy of the harness. `verify.mjs ID` builds the saved snapshot. `follow.sh ID` prepares a fresh copy for `trace.mjs ID --replay`, which applies the follow-up. `isolate.mjs ID` checks the consumer boundary. Run `strict.mjs base`, then `bash assess.sh ID desktop package strict install` from the same environment. These commands write new measurements. Do not overwrite your evidence copy.
