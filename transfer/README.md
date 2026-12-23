# Hub architecture handover

Six chronological Markdown notes gave 120 correct answers out of 126, versus 86 with just the newest note. Adding four real Hub manuals left the score at 120. The gap came from one writer changing two direct calls in the first edit. All three readers followed that version. The study found no decline with length in this range.

Indexed Markdown and CALM both gave 126 correct answers. Neither format proved better for writing code. All three agents with notes and all three with CALM passed the Java checks. Two of three agents in each of the other groups passed. With only three histories per format, treat differences as examples, not rankings.

## What changed

This is a design exercise based on [Hub archive behaviour](https://github.com/finos/architecture-as-code/blob/7b95b9d0b2769ab5069978201558c32632c6dcbd/docs/docs/calm-hub/mcp-and-api.md#L161-L168), not a history of real product releases. The nine initial components and ten calls grew to 17 components. Alerts, mirror and the component boundaries are proposed examples. No FINOS code changed.

`study.mjs` has the starting facts, seven orders, writer instructions and the two record editors. Claude Haiku 5.5, Claude Sonnet 5.6 and GPT-6.2 Sol rotated through each history. Each stage had one request per model per format. A fresh request saw the published base, the order, the format instructions and, for the merge, both candidates. It did not see the previous conversation. No generator kept the documents in sync after the start.

| File prefix | What a writer did |
| --- | --- |
| journal | Append a note. Later decisions supersede earlier ones. |
| manual | Rewrite a single unindexed handbook. |
| index | Edit lines for component IDs, roles, direct calls and numbered rules. |
| calm | Edit CALM 1.4 records by ID. The profile uses `connects` from caller to dependency, `metadata.kind` for entry points and descriptions for policy. |

The digit after the prefix is the history: 0 = A, 1 = B, 2 = C. The last digit is the task. Published stages 0, 1, 2, 3, 6 and 7 correspond to Hub versions 1.0.0 through 1.5.0. Stages 4 and 5 are parallel drafts from stage 3. The stage 6 writer had to update stage 3, not a draft. An editor preserved untouched indexed and CALM records. Both rejected one Haiku edit that tried to remove a relationship present only in a draft. We allowed a retry after seeing the errors. Both retries worked. See `authors.json` and `answers.json`.

## What readers understood

`readers.mjs` compares answers with the intended design. Arrays are sets for scoring except the ordered mirror result. With no records all readers correctly declined to guess. The other comparisons use nine reviews per condition: three readers for each of three histories. Do not treat the 126 fields as independent trials. One error in a shared source can affect three readers. `readers.json` gives every miss. Model numbers 0, 1 and 2 mean Haiku, Sonnet and Sol.

- The eight stable fields scored 66/72 at stages 2, 3, 6 and 7. The last-note test withholds earlier facts. The long-input test appends Hub extension reference guides after all six notes. Neither simulates searching an unfamiliar repository, a long conversation or thousands of conflicting decisions.
- In `journal0-1.md` the writer explicitly replaced both direct storage calls with indirect calls. `manual0-1.md` lost the counts call. We expected both to stay because the general instruction preserved dependencies and only search explicitly moved off storage. The order did not name those two calls as exceptions. A clearer order could avoid the disagreement.
- In history B the handbook placed numeric ordering under Export at stage 3. The alerts draft narrowed it. The merge carried that forward and stage 7 explicitly restricted it to export. `short.mjs` added clarifications to all three affected histories with hindsight. The nine new reviews were exact. No coding agent received these corrections.

`answers.json` contains 84 writer calls, two retries and 84 reader calls. `short-answers.json` contains 36 follow-ups: nine corrected prose, nine compact CALM and nine each for full and scoped alerts. These are recorded model requests and outputs, not 206 tool-using agents. The counters in `cost.json` use tiktoken 0.14.0, o200k_base, as one reference scale. They exclude agent tool calls and hidden messages. They are not provider prices or wall time. Writer effort depends on the editor, not just the format.

## What coding agents built

`app.mjs` records the adapter brief and allocation. A separate tool-using agent took each final history. Each model handled each format once. Markdown was local. For CALM the agent had the exact mapping and version in a disposable Hub and could use the CLI or the API. We tested handover from a known location, not blind discovery. `Bridge.java.txt` is the skeleton. The `rNN` files are the submitted Java and impact lists.

`check.mjs` builds each submission against Hub helpers and runs `Probe.java.txt`. We wrote these tests after seeing the code. All 12 got the four entry-point sets right, even with missing direct links: storage remained reachable. This is not a code-to-model conformance check. `r21` kept provider order instead of numeric order. `r12` sorted reversed numeric rows again. The latter is arguable: `index0-7.md` assigns ordering to the pager as well as asking mirror to reverse first. Discounting that case gives indexed Markdown 3/3. No result here establishes a reliable implementation advantage.

## Which work the tools did

`hub.mjs` validated 24 CALM snapshots, including six drafts. A disposable standalone Hub stored 18 releases. CLI pull preserved the document with its assigned ID and title. MCP getArchitecture returned the same graph and title without the ID. We recorded 15 adjacent CLI diffs and three six-version timelines in `hub-results.json`. We did not time human reviews. The Markdown arm did not receive a comparable server.

`pattern.mjs` compares an authored CALM pattern and an exact-row check for the local Markdown syntax. Both accepted the original and reordered input and caught both missing, one missing and a changed destination. Strict CALM validation alone allowed all three. Both missed an error expressed only in sorting text. These follow-up mutations were not fed to writers. The Markdown check only recognises two rows. The pattern also checks that the nodes exist. Neither checks Java.

`focus.mjs` is a read-only prototype for this profile only. It walks calls and lists upstream entries for a named node. It does not resolve general CALM semantics, controls, interfaces, file bindings, ADRs or rule ownership. It rejects some unsupported inputs but cannot detect every omission. `scope.mjs` checks all three final CALM histories: choosing lists names mirror as a caller yet loses its reversal instruction. Choosing mirror recovers the rule. This checks content, not how another model would act. For alerts, we selected the starting point manually. The smaller median prompt was 500 tokens versus 2,103. All nine reviews in each group were exact. A comparable projection of the Markdown index was not measured.

## Replay without model access

Use Node 26. From the extracted `transfer` folder, `node focus.mjs calm1-7.architecture.json alerts` prints the focused view. For the complete replay, inspect the Java submissions before executing them. Use a disposable [pinned checkout](https://github.com/finos/architecture-as-code/commit/7b95b9d0b2769ab5069978201558c32632c6dcbd) with the CLI built, Java 21 on PATH and `calm-hub/target/classes` compiled. Extract `transfer` into `.amp/in/orb-backup/` and run from that repository root:

```sh
set -e
d=.amp/in/orb-backup/transfer
for step in study readers short scope audit check pattern; do node "$d/$step.mjs"; done
uv run --with tiktoken==0.14.0 python "$d/cost.py" | diff - "$d/cost.json"
```

This verifies the saved requests, responses, edits, verdicts, graph snapshots, prototype, Java checks, pattern and token counts. It does not call any model or start a Hub. The original Hub run is recorded separately. `hub.mjs` reads an already populated local Hub on port 14871. Its `--write` option is only for populating a new disposable standalone instance with the expected local ID base. Do not point it at a shared server. The generation switches in these scripts require the original collection environment and are not part of the replay.
