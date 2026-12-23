# CALM Hub: does the format change the outcome?

The strongest result is about selecting the right architectural boundary. In 18 new Sonnet requests on the same nine code snapshots, the original query led to 1/9 passing implementations. Querying the dispatch bridge instead led to 9/9. Both source formats could supply exactly that query. This follow-up was designed after seeing the failure.

## What changed

Six proposed stages, labelled months, use five upstream snapshots from 14 November to 20 December 2026. See `design.mjs` for full pins and `tasks.mjs` for the work orders. The preview adapter and its policy are experimental. They were not deployed by FINOS. Each book retains the previous decisions, adding new ones and explicitly retiring four. The new subscription is absent from the published graph when requested. Its general owner and pin rule already exists. The experimenter knew future tasks when designing the books. This tests transfer to a new role, not a blind forecast.

| Month | Task | What distinguishes a conforming result |
|---|---|---|
| 1 | MCP preview | Interactive switch, principal, dispatch bridge and no empty sends |
| 2 | Chooser in two teams | Provider pages in store order, presenter does not page again |
| 3 | Archive rollout | By-ID reads and lists differ on all-hidden histories |
| 4 | Nightly subscription | Honour recorded owner and explicit pins independently of the MCP switch |
| 5 | Live card and migration | All implicit previews use one visible-only resolver; preserve exact pins and details |
| 6 | Newest first and row action, in two teams | Move paging to presentation, reverse first, dispatch the displayed revision and never a hidden one |

## Matched experiment

`design.mjs` defines the facts once and emits six Markdown guides and six CALM 1.4 documents. The guide has stable node IDs, typed index rows, reader-to-dependency pairs, control IDs, scope and state. This is structured prose with a custom grammar, not arbitrary text. CALM uses service nodes as logical parts, connects relationships and controls with local state semantics. Neither format discovers the correct dependencies. The query engine and Java tests are local code, not native features of CALM. Generating both from one definition removes differences in authoring and prevents any estimate of authors' effort.

1. **Indexed prose** and **whole CALM** receive the entire persistent guide or compact JSON on each change. No retrieval tool or test feedback.
2. **Query CALM** gets an index and one batch of up to four IDs. For each key, the tool returns live downstream rules and the exact upstream entry list. This supports two questions with different directions. Picking the impact target need not retrieve a caller's constraints. We asked each model to plan once per task and reused that choice in all three query conditions and repeats. There are 24 plans, not 216 independent decisions. Before scoring, an ambiguous instruction and concurrent requests led to an abandoned planner calibration. None of those outputs entered this study.
3. **Checked CALM** and **checked prose** receive the same query service. On a visible test or submission failure, they also receive one repair attempt with the relevant rules and errors, after the two teams integrate. Repair selects rules by failing method, including the command bridge for a new subscription. This is richer retrieval and extra inference, not merely a pass/fail signal. Control five reads the Markdown table rather than the CALM file. All 131 single-node responses match across formats. For the same prior, the script asserts identical rendered prompts for the matched formats. Of 72 actual primary pairs, 53 had identical prompts; previous code sometimes differed. Of the 43 equal-input pairs with two non-empty answers, 32 replies matched byte for byte. The other 11 need not differ in behaviour.

`run.mjs` reconstructs 45 paths: five conditions × three models × three repeats. Each of 360 work orders is a fresh Amp model request with no file access, chat history or free-running tool loop. It sees its own path's prior adapter code and the current policy input. Independent teams get the same prior and neither sees the other's answer. Later tasks inherit retained expressions including faulty ones. An absent or disallowed expression is marked missing and omitted from the next coding prompt. A missing method prevents a pass until replaced. No human fixes or best-of selection. These are small Java 21 method bodies, up to nine together, not unconstrained project migrations.

`answers.json` contains the 24 plans, 360 first submissions and 39 repair attempts. Keys are zero-based path, month, zero-based team and phase (0 plan, 1 code, 2 repair). Requests used medium effort as requested via Amp, 1,024 output tokens for planning and 2,048 for other calls. Provider handling of effort and internal token usage is not observable. Two transport failures without answers were resubmitted; output limits remained failures. The data include related observations and repeated prompts, no independent random seeds. Do not treat checkpoints as independent samples. Scores measure code and exact impact sets separately. Correct impact answers can include copying graph results. The agent did not need to verify graph completeness.

## Checks and audit

`probes.mjs` extracts exact Hub files from Git, allowlists expression tokens, compiles with `javac --release 21 -proc:none` and runs `Fixture.java.txt` in a disposable process. Real classes: ResourceVersion, PageRequest and ExtensionProxyRequest; from month 3 also Archivable, CurrentVersions and ArchivedItems. Trace doubles capture transport, principal and version. Counters record use of the shared functions. We did not execute generated requests through the live proxy, ACLs, network, audit sink, scheduler or real UI. Tests sample outcomes, not every decision or call path. The owner check requires both a successful subscription and no dispatch without an owner. Basic checks assert only simple returns, not authority or visibility. Separate cases are held back from repair, including archived chooser actions. The six references passed, and 43 seeded wrong implementations failed a visible check. Additional malformed and uncompilable controls failed separately.

`results.json` records the original sandbox decisions. `audit.mjs --audit` rescored all 15 Sol month-six first submissions with Java streams admitted. The original guard rejected 11 valid expressions before compilation. All 11 unchanged commands passed all 24 checks. The portal credits those first submissions and does not penalise three unnecessary repair attempts. Raw input totals still include those attempts. No later task could inherit the difference. A test failure means at least one sampled case failed, not one distinct production bug. A checkpoint needing review is a proxy for intervention, not actual human effort.

`tokens.py` uses tiktoken o200k_base on prompt strings. Planning cost counts in full on each use even though planning was shared. Counts exclude completions, hidden instructions and reasoning. `audit.json` records the actual caps, matched pairs, query results, guide versus CLI graph edits and `git diff --no-index --numstat` additions plus deletions. Formatting drives line counts. No billing, reviewer time or input saturation was measured.

## Separate sensitivity runs

- `budget-answers.json`: repeated the 15 original Haiku month-three coding requests, changing only the output limit to 6,000. All produced answers, 11 passed the full integrated suite. Four inherited missing functions. These are separate from the original scores.
- `extended-answers.json` and `extended.json`: five additional full Haiku paths at 6,000, one per condition, reusing eight plans. 40 coding calls and six repairs. The samples are too small to rank formats. Phase 4 is code and 5 is repair.
- `route-test.mjs`: 18 fresh Sonnet calls on the nine query-arm histories before month four. Phase 6 repeats the original query. Phase 7 replaces `proxy` with `forward`, which also reaches `proxy`. This supplies D4 and D12 and changes the impact context. It does not isolate a single sentence. No repair. The new route was chosen with hindsight. All nine snapshots share a single original plan.

## Reproduction

In a disposable checkout at `7b95b9d0b2769ab5069978201558c32632c6dcbd` with full Git history, extract the archive at the root. Use Node 26 and JDK 21. Review all code before execution. These commands need no models, network, database or credentials:

```sh
node lab/hub/probes.mjs --controls
node lab/hub/run.mjs | cmp - lab/hub/results.json
node lab/hub/run.mjs --extended | cmp - lab/hub/extended.json
node lab/hub/audit.mjs --audit | cmp - lab/hub/audit.json
node lab/hub/route-test.mjs | cmp - lab/hub/route-results.json
```

The interoperability test is separate. We built Hub 0.11.0 from the tools snapshot with `./mvnw -pl calm-hub -am -Pserver-only -DskipTests -Dquarkus.profile=standalone package`. We started the JAR in standalone mode bound to loopback port 14871 with an empty disposable Nitrite directory. `node lab/hub/publish.mjs --write` creates a local namespace and posts the six versions. Never point it at shared data. A schema-valid file alone was insufficient: Hub required a title. The script adds the title, description and canonical ID. Without `--write` it checks existing versions only. It resolves the internal architecture ID from the name mapping, reads Hub's implied timeline and fetches each moment's actual document. With the pinned CLI built, it checks strict validation and compares graph changes against the five `change-*.json` files from direct CLI diffs. The evidence is `roundtrip.json`. The model calls used local files, not HTTP. The demonstration proves the tools exchanged the same design; no automatic policy enforcement follows from storing it.
