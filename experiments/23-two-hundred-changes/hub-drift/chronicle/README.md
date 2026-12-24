# Can agents keep the architecture current? Test 23

At 200 Hub changes, 136 of 882 current facts were incomplete. Of 188 distinct gaps over the whole run, 187 were present when the fact first mattered. **Review the first edit.** Reading a larger history cannot recover a fact nobody put there. The coding results do not establish a reliable advantage for CALM or either Markdown format.

## Replay without a model or network

Extract `hub-drift.tar.gz`. From the extracted `hub-drift` directory, use Node 26 (tested with 26.15.1):

```sh
sha256sum -c SHA256SUMS --quiet
node chronicle/reconcile.mjs
node chronicle/audit.mjs
node chronicle/score.mjs | cmp - chronicle/report.json
```

The first command checks the distributed files. The next rebuilds the answer key from both independent assessments, rulings and agreed facts. The audit checks the frozen inputs, job order, outputs, inherited hashes, page accounting, saved validation receipts, node links and 162 readings. The last command recalculates the report from the adjudicated ledger and original results. Silence from `cmp` means it matches. The code does **not** decide which English sentences are equivalent. Inspect those judgements in `chronicle/checkpoint/gaps*.tsv` and `keeps*.tsv`.

To also rerun all 108 submitted adapters, use disposable Linux with unprivileged user and network namespaces enabled, `unshare` from util-linux and Node 26. Read the code before running it. The workers' adapters run in separate permission-limited Node processes with networking isolated. This step compares all 729 registered results and 81 exploratory results, including observed outputs and service calls, with the saved files. No language model runs again.

```sh
node chronicle/audit.mjs --replay
```

Neither command re-fetches GitHub, rebuilds the CLI nor invokes a new agent. The original run replayed successful reads against the historical Git objects at submission. The offline check verifies intervals for every named source, and content hashes for included records and packets. Git blobs, whole diffs, chat transcripts and private account records are not bundled. For a source check, fetch `finos/architecture-as-code` separately with full history. This command must reproduce `history-prep/sources.tsv` byte for byte:

```sh
git log --no-show-signature --first-parent --reverse -200 --format='%H%x09%P%x09%cI%x09%s' 3946ee9f582818a124061858d9cc83c7e00a4a67 -- calm-hub/ calm-hub-ui/
```

## What was compared

One history per writer and format. The first digit identifies the writer: 0 Haiku 5.5, 1 Sonnet 5.6, 2 GPT-6.2 Sol. The second identifies the record: 0 append-only dated notes, 1 a current Markdown index, 2 a CALM architecture. Each started with the same 24 statements from `8394ce9`. The CALM 1.2 documents use nodes and relationships plus free text attached to node IDs in `metadata.decisions`. That convention belongs to the experiment. We did not supply an intent decorator, retrieve a slice automatically, or tell writers which facts to change.

We replayed the last 200 integrations touching Hub or Hub UI at `3946ee9`, from 22 October to 23 December 2026. This selection omits changes that touch only other packages. It measures what was merged, not deployment. One historical PR was unavailable (042). The collectors recorded 26 dismissed reviews as unknown, omitted later comments and recovered earlier descriptions where possible. PR approval can change the design even if an older ADR disagrees. Approving a proposal does not mean shipping it.

The pre-run key required updates at 100 integrations, with 114 facts and 16 replacements. No update was required at the other 100. Two independent reviewers agreed on 167 classifications; their decisions and the arbitration are in `key.json`. The first 25 changes stopped for review. The owner then removed the spending stop. We retained the same tasks, six concurrent slots, 192 KiB reader allowance, inherited records, models and no-repair rule. The SHA-256 of `freeze.json` is `bc0b2aeeaf3e033eceb603557a975f89dec1d0be8f45663f1a798b25856718a8`.

## The smallest unit that went wrong was usually one clause

| Record | Missed updates / 300 | Extra edits / 300 | Complete facts at 200 / 294 | Exact code / 24 | Excluding 175 / 21 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dated notes | 64 | 29 | 244 | 20 | 18 |
| Indexed Markdown | 46 | 37 | 258 | 20 | 18 |
| CALM | 69 | 25 | 244 | 22 | 19 |

An update fails once if any new fact is incomplete at introduction. Of 179 misses in 900 opportunities, 45 got no edit and 134 got an edit. Of the 188 edits where none was required, 97 corrected or retired something stale and 91 added detail. Historical qualifications such as “not in this merge” stay true when a later merge adds the feature. A correction of an incidental statement need not repair a scored fact.

Each gap is one continuous period for a fact in one history. Ledger columns: chain, fact, first step, last step inclusive, omission/contradiction, dimension affected, status, reason. `both` applies when a shared statement covers intent and behaviour. Count the union, not the sum. 176 omissions and 12 contradictions produced 15,198 affected fact-snapshots across 1,499 versions. Writers repaired 12 gaps, new decisions retired 40, and 136 remained. The only later loss was a rewrite at 060 in 21 that no longer explicitly excluded `building-blocks/`. If the two remaining folder names imply exclusivity, there are 187 gaps, all at introduction. We did not systematically test all incidental claims or continued accuracy of the 24 starting statements. Extra statements are not necessarily errors. One premature claim that MCP could dispatch commands in 12 at 068 was withdrawn at 069. The dated histories acquired headings, citations and bullets, but no component index.

Of the 48 facts from changes 1–100 that still applied at 200, 84 of 432 instances were incomplete at introduction. Five were later fixed and one previously complete instance lost a clause. For the same cohort, 80 remained incomplete at 200. Errors accumulated mainly because new facts arrived, not because old correct ones disappeared. The tasks, subjects and number of new obligations differed by period. We did not vary context length independently. Full inherited-record retrieval fell from 218/225 to 28/225 turns per block. That counts bytes returned by the reader, not attention or context occupancy. The largest final file was 195,699 bytes. None of the 1,800 writers used the last byte of the 196,608 allowance. Some used local copies directly.

Removing the 33 disputed changes leaves 55, 40 and 60 misses out of 273 per format. Dropping 190 and 192, where release selection and the instruction to ignore release chores could conflict, leaves 60, 42 and 63 of 294. At 046 we distinguish the approved reservation rule from the implementation with an unusable root. Excluding that step leaves 62, 43 and 67 of 297. Requiring both paging cases by name at 097 adds one miss per format. These are separate sensitivities.

## Follow a handoff

Inside `chronicle`, start with `packets/097.txt`, `key.json` and the [original search condition](https://github.com/finos/architecture-as-code/blob/338d62ed9cd028576d3f5d386afb066d68bc34e3/calm-hub/src/main/java/org/finos/calm/extensions/ExtensionSearch.java#L144-L146). Compare `study/02/write/100/hub.architecture.json`, `study/12/write/100/hub.architecture.json` and `study/22/write/100/hub.architecture.json`. Then inspect their `code/100/adapter.mjs` and `checkpoint/code/02100c.json`, `12100c.json` and `22100c.json`. All nine writers retrieved the full Java file or its file diff. The three records naming both cases led to three passes, the three with conditional language to one and the three silent on suppression to none. Each wording category belonged to a different writer model. This is not a randomised comparison of wording.

Each of eight checkpoints had nine new developers with just their own record history and a small JavaScript job. Sonnet took 025, 075, 125 and 175. Sol took 050, 100, 150 and 200. A pass requires exact outputs, unchanged inputs and expected calls on every registered probe. 62/72 passed (308/324 probes). At 025 one history omitted the public origin and its developer guessed localhost. At 050 one index applied a domain check to GitHub instead of a namespace check. At 150 two records omitted archive inheritance. One developer guessed right. Passing is not proof that a record was sufficient.

At 175 all nine returned the right transcript and kept sensitive data out of the audit. One assumed an attachment had already been sent. Another used the [actual Hub audit representation](https://github.com/finos/architecture-as-code/blob/79aed6bd2d116aa11b4d2c7d943ba0ac7587ca65/calm-hub/src/main/java/org/finos/calm/extensions/ExtensionFormFiles.java#L575-L578). We retained both fixture failures. Leaving the task out reduces the CALM margin to one. Supplementary probes after seeing the submissions never change the score: 41/45 for lookup ambiguity, 29/36 for legacy decorator targets. Only 2/9 accepted a repeated copy of the same URL, under the plural reading of [ADR 0024](https://github.com/finos/architecture-as-code/blob/a96213f04af72715da83f8da2215433eaf918efe/calm-hub/decisions/0024-whole-target-decorators-have-no-applies-to.md#L34-L43). The assignment did not call out duplicates.

At 136 we also forked the nine histories. Each fork inherited the code as well as the record over four jobs. All 36 delivered adapters passed 405 probes. All 27 required record edits happened, versus 24 in ordinary maintenance. Requiring each contract clause including explicit REST and MCP agreement gives 24/27 complete in both. Crediting the common store rule alone gives 26/27 for the fork. See `checkpoint/fork.tsv`. These jobs signposted the feature and were much smaller than a product migration.

## Evidence and limits

- `protocol.md`, `station.mjs`, `tickets.mjs`, `cases.mjs`, `judge.mjs`, `calibration.json` and `freeze.json` define the experiment. `assignment(chain, stepNumber, kind).brief` reconstructs each instruction; the shared wrapper is in `open`. `study/waves.jsonl` pairs each dispatch list with submission IDs. The 25th-step score file is named by chain alone; other code filenames append the step and `c` or `f`. `study/XY/write/NNN` contains the submitted record, page log and receipt. `code` contains fresh adapters. `fork` contains both. No adapter fed back into ordinary maintenance.
- `allocation*.json` maps each reader alias to a history. `blind*/.../reading.tsv` holds the two readings per history per checkpoint, with sources cited. The readers could see format, not the key or writer identity. Their duplicate inputs are omitted. The first batch uses `blind` without a suffix. `audit.mjs` handles a repeated topic column and one decoded JSON quote. These are readings, not 162 independent verdicts. Six post-run analysts and the study coordinator compared the extractions, records and key. The TSVs are judgement calls, not another part of the pre-run freeze. `checkpoint/adjudicate*.md` contains provisional observations and deviations. The final ledger takes precedence.
- The original CLI checked 600 main and 12 fork CALM versions, 339 distinct contents, with `validate --strict`. `checkpoint/validation` holds the receipts by hash. All passed. A separate check resolves every relationship endpoint and all 31,883 decision-to-node references counting repeated versions. Neither check can infer omitted policy. Model validation was outside the writing loop.
- Some agents inspected directories, used local files or temporary helpers, or combined reads outside instructions. No known cross-history or key access. The shared workspace did not enforce isolation. The reader logged 503 invalid or failed requests on 279 writer turns. Byte unions count each named source separately. Only successful calls consume the allowance. One 025 reading reported an error after saving; the file checked out. One combined dispatch at 139 and two at 197 failed before any read or submission. Identical replacements ran on unchanged inputs. No submitted answer was retried. Thus 35 of 36 combined first dispatches delivered; excluding the affected history leaves eight complete forks.
- `checkpoint/usage.json` covers the whole thread for 12h 13m 27s, including simultaneous jobs, coordination, checkpoint readings and a pause. Amp recorded 1,368,445,481 input tokens including 1,285,070,312 cache reads and 10,194,189 output. The model totals are not writer-only. The recorded $0 in Amp inference credits does not include subscriptions or infrastructure. No subscription dollar estimate. Initial preparation and final reconciliation and publication are outside this window. `forecast25.json` and the two later usage files use different, overlapping windows with the main total. Do not add them to it.

Each format had just three inherited histories. This was a comparison of the records agents wrote and the small tasks their successors could complete. It was not a test of 1,800 independent projects, architecture drift detection against a running service or the ability to deliver 200 product changes.
