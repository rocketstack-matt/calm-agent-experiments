# Guided review: browser follow-up

This includes the original guided review evidence in full. Nothing here replaces the initial public or private scores. `birch` is Sonnet and `cedar` is Sol. The original assignment, exported patch and grader are under `review/scores/<name>`. See `READ-REVIEW-FIRST.md` for the original evidence and its limits.

From the extracted root run `sha256sum --quiet -c browser.sha256`, then `python3 -B review/supplement.py`, `python3 -B review/browser_evidence.py` and `python3 -B review/repair_evidence.py`. These check file integrity, the original archive, the first browser comparison and the repaired submission respectively. Use Python 3 and Node 26. The replay checks saved evidence against the recorded assignments, builds, test sources and expected cases. It does not run Hub or a coding agent. A checksum is not a signature.

## Sonnet fixed the first choice of assistant

Start at `review/scores/birch-repair/public-repair.json`. `repair.md` is the agent's account. `repair-only.patch` shows the change from the original Sonnet submission and `candidate.patch` shows the complete wave. The only feedback concerned the first choice after following an Extensions link. Sol needed no public repair. No agent received the private results.

Compare `observations.birch` and `observations.birch-repair` in that file. In the adapted public gate the first choice went from zero to one opening for `svc`. Both builds passed the 19 proposal checks. The original text and role selectors still miss equivalent controls. The raw verdicts remain unchanged. `review/type-control.json` records a separate two-file diagnostic using `review/type_comparison.cjs` on the clean install. A named import was tried in memory only. The test file gained one diagnostic. The offline replay checks the counts, not the compiler itself.

`review/reader/offers.mjs` tests sharing from a namespace and after an unshared message, New conversation and Share. Sol displayed shared state but sent zero opening requests after reset. This does not test the next user message. `review/reader/availability.mjs` holds the menu response and checks that no composer or chat request appears until availability resolves. It recognises visible loading text or a labelled spinner. Both checks supplement the original scores.

## MongoDB needed more free disk to create an index

Under `review/scores/birch-repair/`, `bootstrap-503/` and `isolated-503/` preserve two incomplete runs of the frozen history test. Hub rejected the first MongoDB setup write while reporting a migration. A diagnostic that waited for a read to succeed timed out (`timeout-503/`). A separate reproduction captured MongoDB error 14031 in `mongo-diagnosis.log`: the index required 524,288,000 free bytes and only 503,009,280 were available. After removing the grader's temporary dependency installs, we used the original history suite for `results/history.json`. `review/repeat_history.py` checks the build identities, seals and unchanged non-history results. The frozen grader independently checks the resulting summary.

## Trace a result

`review/browser-evidence.json` indexes the six suites per build and two extra reading and sharing trials. Each `file` path starts in `review/`. Read `report.json` for matched, failed and missing checks, then `raw.json` for provider calls, browser actions and errors. `review/browser-inputs.json` identifies the exact companion observer versions. These are separate observations with adapted navigation, not a matched rerun of the whole experiment. The archive omits exploratory iterations of the browser adapters. The public cases do not use a second selection or a forced UI state.

- `alternate-quarry/` contains the guided form, wizard and save checks. Only the `historical-transition` run serves as the control. See `PUBLIC.md` and `PRIVATE.md`. The original log-format assertions and the separate audit observation are both retained.
- `alternate-companion/results/` includes the scripts with each run. The original historical run under `scores/historical` is the control for any unresolved private navigation. A failure to find a named control is not evidence that the feature is absent. `alternate-companion/supplementary/` contains diagnostic actions outside the scores. The two Sonnet recordings used different probe revisions; the first selection returned to Details in both. Only the later UI-action source is supplied. A second selection never counts as a public pass.
- `reader/reading.mjs` measures the first genuinely overflowing ancestor, or the document if none overflows. The provider pauses after 100 lines while the test scrolls back to 100 CSS pixels. The test releases the reply and compares the scroll offset and the first line's viewport position. It also opens chat from the selected resource, checks for no initial dispatch, then explicitly shares and compares the single request with the stored document and selected node. This does not cover every step of the original unshared-message or namespace journey.

The independent observations do not award a handover. The matching record list and the ability to activate the latest badge directly are separate questions. No product changes are included.
