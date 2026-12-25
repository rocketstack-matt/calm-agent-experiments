# Hub extensions: the first change

Two of three agents in each group delivered the queue journey through the browser, CLI, REST and MCP, a shared dispatch policy and a shared decorator writer. None earned a complete independent sign-off. Five submissions had confirmed gaps. Sonnet with the specification alone gave the strongest result, with some requirements still unverified. This is one assignment per model and treatment, not a ranking or a measurement of review effort.

## What the agents received

Read `protocol.md` for the frozen question, instructions and acceptance rule. `spec/` and `calm/` hold the exact input packets. Each has the same 23 behavioural cases. The reference links called `covers` are the only differences inside the specifications. The CALM group also had the architectural transition, intent, guide, source map and context command. The spec itself already required one Hub policy and retirement of the dedicated deployment panel. This is a test of adding the whole guidance package to a detailed specification. There was no indexed prose, architect, independent feedback or repair round.

Start: https://github.com/finos/architecture-as-code/tree/f5898a249c8a0b056a25ba511c8974a4a65684da. The experiment exported this tree without `calm-hub/decisions` or `calm/architecture` and made a private Git root with tree `9e888ba696e8be3eb45a4c10f6d078f3835b9847`. `inputs.json` records the synthetic commit. The historical reference was https://github.com/finos/architecture-as-code/tree/96fe3674a2b122243a0d619ea0ff77b109e3197d. Agents did not receive it.

## How to read the evidence

Run `python3 verify_comparison.py` after extraction. It checks the archive manifest, pre-run hashes, case equivalence, patch hashes and recorded observations offline. It does not execute the submitted code. `summary.json` gives the independent counts. Use `scores/<letter>/evidence/candidate.patch` against a clean copy of the start above. Each patch reproduced the submitted Git tree. `stat.tsv` includes tests and documentation. `report.md` is the agent's own assessment. Some reports refer to local files outside this archive. `run.json` lists initial build steps, return codes and durations in seconds, not coding time.

| Model | Specification | Specification plus CALM |
|---|---|---|
| Haiku 5.5 | D: catalogue work only. The specified quoted backend key failed. An unquoted diagnostic exposed the catalogue but no dispatch. | B: REST, CLI and MCP worked for the queue. No browser implementation, built-in views or reserved history. A command parameter selected another route. |
| Sonnet 5.6 | E: all matched independent probes passed, including both data stores. Full acceptance remains open. | C: main journey and ordinary history worked. Rejected a 34-digit integer on both stores with 400. |
| GPT-6.1 Sol | A: two calls to the dedicated deployment panel remain. MongoDB rejected the integer with 500 and changed a nested `{"$numberInt":"003"}` to 3. | F: no active panel calls. Unused source remains. Preserved the nested object, but MongoDB still returned 500 for the integer. |

The reference preserved both inputs on both stores. Both Sol submissions also accepted malformed targets when the document cited the CALM 1.3 decorator definition by fragment. Both returned the array wrapper in MCP structured output but a bare array in text. We report this text difference separately because the specification is less explicit about the text form. B and F started with a 301-second token lifetime setting. Their code checks the limit later. Startup success does not prove either issued a token above 300 seconds.

## What the checks cover

Read `scores/<letter>/results/` and `scores/reference/results/` side by side. The reference is a calibration, not another agent. Different files can repeat an observation. Do not sum rows into an accuracy score.

- `probe.json` and `observations.json`: clean production UI in Chrome with a disposable Hub and provider, CLI and MCP requests, identity, refusal with no provider call, shared 32-call budget and recovery, lost replies, ordinary history, read-only mode and disablement. D's extra run used unquoted settings and is diagnostic only.
- `startup-probes.json` and `startup-reasons.json`: boot one valid setup before testing 18 invalid variants. D stopped at the valid setup. `boundaries.json` adds a new manifest with route collisions, tool output, domain permissions, limits and timeouts. D lacks dispatch so these tests were blocked.
- `trace.json`: selected compiled calls from REST and MCP and source references to the deployment panel. Inspect the matching patch for alternative layouts. A, C, E and F had shared dispatch and writer responsibilities. B had shared dispatch only. The trace is not an exhaustive call graph.
- `history.json`: original historical harness diagnostics, including Git-backed mode. The harness assumed historical JSON shapes and message text. For example, E returned an extra top-level ID. The resulting early stops do **not** count as product failures. C refused the large integer before reaching the Git-backed write test.
- `stores.json` and `durability.json`: follow-up public API probes for data preservation, transitions between reserved types, stale updates, history and deletion, UTF-8 limits, schema checks, invalid fields and reading history after restart. Both stores ran on disposable data. Missing replacement blocked later tests on D and B. These follow-ups compare independent results without imposing the historical response shape. They do not reproduce every original history test.
- `packaged.json`: built a JVM package with staged UI and schemas, installed the packed CLI, checked built-in views by type, loaded bundled assets and exercised existing publish and browse behaviour without an external extension. This excludes native, Docker and live identity providers.
- `lab-java.json`: selected Java tests, not full CI. F's initial evaluator copy omitted the CLI. `without-cli.json` records that failure. The rerun linked the candidate's own CLI into the fixture. C and E reported a separate failure in an unchanged fixed-port assertion when they ran their wider Java suites with an ephemeral port. The independent CLI and UI suites ran against each submission's own tests, not a common denominator.

The original evaluator is `wave-1-acceptance.zip`. `evaluation/` contains the comparison scripts, including generated harness variants. These are the research scripts, not a turnkey runner. Rebuilding needs the pinned sources, Node 26, Java 21, MongoDB 8, Chromium, the project dependencies and the original fixture directory layout. No runtime secrets, installed dependencies or databases are included.

## What remains unknown

The full browser matrix, concurrent delete/replace behaviour and legacy storage migration were not independently established for all submissions. E's own report covers more than the independent checks. Do not translate its unverified status into a confirmed failure. The protocol was frozen, but the evaluator adaptations and extra checks followed handover. The evaluator knew the assignments. None of the agents received these findings during implementation.

The agents shared an orb. D resumed after a storage interruption. C reported that later repository instructions appeared after the main implementation. E reported using a broad process-stop command; effects on other jobs were not established. F reported an early test using the default data directory outside its workspace. No matching budgets, human review effort, costs or accepted PR counts were established. No product change was published.
