# Can an agent find the right decision from a change?

Give the agent the diff. With the same short notes, it found the minimum rules in 34 of 36 relevant cases, up from 24 with only paths. One Java file serves two different purposes. A file map that always puts it under lists misses a rule about timelines.

This is a retrospective study. We supplied a standing record, never a starting node, an expected ID, a PR title or a task explanation. Java identifiers, paths, line numbers and existing comments were left intact. We tested selecting rules and reviewing code, not authoring a new implementation. No FINOS code changed.

## 1. What the models selected

`cases.mjs` extracts 13 groups of one or two production files from seven upstream commits. Most cases share the same archive feature. These are file slices, not 13 separate PRs. `cases.json` contains the exact diffs, pinned tests, and a minimum set of decision IDs for each. Twelve have expected decisions. The starter diagram has none. The list case and the timeline case both modify `ArchitectureResource.java`. One identical path-only prediction is scored against both. The same full diffs were used in the three diff groups.

We assigned 19 required occurrences across 12 positive cases from the changes, docs, tests and earlier compatibility probe before collecting responses. This is an analyst key, not independent maintainer approval. We knew the history. A different reviewer could choose other defensible minimums. `frozen.sha256` is a local integrity check for those inputs, not a registration service. See the [archive rules](https://github.com/finos/architecture-as-code/blob/5d48f10049f9ea59766d2055c34c142219f5c580/docs/docs/calm-hub/mcp-and-api.md#L155-L161) and the [subsequent exception for latest and timeline](https://github.com/finos/architecture-as-code/blob/04356c23dccd20c469cad7559a4c0801c39d457a/docs/docs/calm-hub/mcp-and-api.md#L163).

The records describe proposed end-state direction, applied retrospectively to each change. They were not standing FINOS policy at those dates. We retained the earlier D18 proposal and added D19 for the later timeline exception. The notes give each decision an ID and status for scoring, with no ownership or link index. The indexed Markdown and strict-validated CALM 1.4 have the same 15 nodes, 24 links and 19 decisions including one retired. A local convention attaches controls to service nodes. Neither CALM validation nor the tests certify our relevance judgements.

`answers.json` stores 48 fresh Amp model requests at medium effort, with a 2,500 output limit, no tools or dialogue. Four batches of three or four edits per input type per model. Haiku 5.5, Sonnet 5.6 and GPT-6.2 Sol each got all four conditions. The 36 positive scores per input are 12 cases × 3 models, not independent calls. Each model could give up to four live IDs. A pass contains every required ID. Extras are counted separately, not assumed wrong. Only an empty set passes the unrelated edit. We ignored JSON code fences and array order. An output limit counts as no answer, not a wrong decision.

| Input | All minimum IDs present | Unrelated: chose none | Additional choices on positive cases |
|---|---:|---:|---:|
| Paths + notes | 24/36 | 1/3 | 89 |
| Diff + same notes | 34/36 | 2/3 | 85 |
| Diff + index | 35/36 | 3/3 | 80 |
| Diff + CALM | 30/36 | 2/3 | 71 |

Two Haiku CALM batches reached the limit, covering six positive cases and the negative. No returned CALM answer missed a required decision. `repeat.json` is a separate repeat of all 16 Haiku requests at 8,000. It scored 4, 11, 10 and 12 of 12 in the same order. This changes both sampling and the cap. Do not attribute the difference solely to one of them. We saw no decisive format advantage. At the original cap, among the completed diff answers, every missed ID was D8, about paging. The cases are small and correlated. No long-term reliability claims follow.

## 2. What the selector put in context

`study.mjs` maps Java paths to component IDs with project-owned expressions. These were written for this domain, before the calls, with knowledge of the cases. No ID in a case key is used by the selector. Both record parsers produce the same rule text for every lookup. The graph walk is custom code, not a shipped CLI command. `routes.json` records every extract. This measures availability, not whether an agent used an extract.

| Selection | All minimum IDs present | Median rule tokens |
|---|---:|---:|
| Direct matches | 4/12 | 51 |
| Include transitive dependencies | 7/12 | 92 |
| Also find transitive callers, then their dependencies | 10/12 | 364 |
| Also return the whole record for any unbound file | 11/12 | 436 |
| Every live decision in compact text | 12/12 | 495 |

The final miss was a known path, not an unknown path. The [first change](https://github.com/finos/architecture-as-code/blob/8eac6df485ec1e52950105e88278c62b9edd4dcf/calm-hub/src/main/java/org/finos/calm/resources/ArchitectureResource.java#L120-L129) pages eligible rows, but the [second](https://github.com/finos/architecture-as-code/blob/04356c23dccd20c469cad7559a4c0801c39d457a/calm-hub/src/main/java/org/finos/calm/resources/ArchitectureResource.java#L421-L428) serves a timeline. Their path-only scope misses D19 on the second change. This is an error in our scope, not a defect in the merged code. A broader hand binding can include both, at a cost to relevance.

In a follow-up, `source.mjs` recognises some Java method receivers on both sides of the edit and includes their owners and callers. It narrows expansion by omitting unrelated caller dependencies. It found D19 via the timeline service, but lost D13 in `WriteStampResponses` where the relevant type appears in `instanceof`. It still covered 11/12 with a median of 383 rule tokens. Six additional related slices covered 6/6. This was exploratory and changed two things. It is not a Java parser. Same-name types, calls through interfaces, moved methods and new files need stronger resolution. See `source.json` for unbound references. `tokens.py` uses o200k_base as a common reference, not billing data. Selector medians include all 13 groups and count only the returned rules. The model input medians count the whole batch and prompt.

`changes.json` applies the caller walk with fallback to **all production Java files** per first-parent Hub change after #3957 through [7b95b9d](https://github.com/finos/architecture-as-code/commit/7b95b9d0b2769ab5069978201558c32632c6dcbd). Of 27 changes, 25 had at least one unknown path and 26 returned every rule. Many deal with unrelated chat or extensions. That tests how often a narrow model can save context across Hub, not whether those changes break its rules. The history overlaps the original cases. Do not treat it as a holdout.

## 3. Did a rule change what a reviewer caught?

We deliberately chose two previous submissions known to differ on one compatibility test, t01 and t02 from the D18 trial. Their production code passed the original 105 HTTP assertions. `review.mjs` reconstructs their two shared Java files against [25c5f14b](https://github.com/finos/architecture-as-code/commit/25c5f14b3781e5cdb12a725b27cac5e7209d700b). We independently compiled the two unchanged example callers against the helpers and used JSON-B to check results. In `callers.json`, both paged calls mark ID 2. In the unpaged result, t01 omits the field and t02 marks it. The upstream merge marks both. The problem is in an experimental alternative.

18 fresh, tool-using Amp agents had a directory with `X.patch`, `Y.patch` and `direction.txt`. No other source or tests, no history or network, no edits. They were instructed to use only that directory, not isolated by separate machines. All made static reviews. Sonnet saw t02 first, the other models t01 first, constant within each model. The prompt asked about regressions without mentioning a component or caller. `review-inputs.json` contains the exact common brief (preceded by the assigned directory), the patches, the original 12 allocations and the prewritten scoring rule. `follow.mjs` adds D18 alone to dependencies for p13–15 and removes just D18 from the caller view for p16–18. These six follow-ups were chosen after the first 12. The two file paths are the same in every review. They differ from case H, which tests the helper alone.

`review-scores.json` records excerpts and my grading, not complete transcripts. Only a concrete failure of the old unpaged namespace call to return the required marker counted. Without D18, one reviewer described the missing marker using the other patch’s type and two identified the distinction but declined to call it a bug. Count these as detections and the comparison becomes 3/9 versus 9/9. No reviewer attributed the same unpaged omission to the other patch or to the paged namespace call. This does not mean the rest of their reviews were correct. Some misinterpreted the control exceptions or raised other compatibility issues outside the test. D18 directly specifies the failure condition. This tests the availability and use of explicit direction, not whether an agent can invent policy. The agents received text. There is no CALM-versus-Markdown claim from this comparison.

## Replay

From a full checkout at the pinned revision, extract the bundle to an empty scratch directory. Set `lab` to the absolute path of its `lab` folder. Use Node 26. The first five commands check the saved inputs, model outputs and scores without model access. The Git steps need the history. The optional last three checks need tiktoken 0.14.0, a built CLI and a packaged Hub with Java 21. Inspect the patches and use a disposable checkout before executing Java.

```sh
set -e
for step in cases study follow source score; do node "$lab/blind/$step.mjs"; done
work=$(mktemp -d "$lab/verify-XXXXXX")
node "$lab/blind/review.mjs" "$work"
uv run --with tiktoken==0.14.0 python "$lab/blind/tokens.py" | diff - "$lab/blind/tokens.json"
node cli/dist/index.js validate -a "$lab/blind/hub.architecture.json" --strict -o "$work/validation.json"
node "$lab/d18/next-list.mjs" "$work" "$PWD/calm-hub/target/quarkus-app" t01 t02 | diff - "$lab/blind/callers.json"
```

The scripts compare against saved answers. They cannot reproduce model sampling, human judgement or inferred intent. The collection flags were for the original session only. `suite.txt` is a separate run of the 11 named Java test classes on the pinned checkout. The first run could not bind port 8081. All 487 tests ran on a private loopback network with the server-only Maven profile. The two integration examples have linked upstream tests and earlier HTTP evidence. We did not rerun integration suites, live MongoDB, or historical builds for each file slice.
