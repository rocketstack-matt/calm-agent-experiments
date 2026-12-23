# Following the plan: tests 9 to 11

These are small, controlled exercises based on CALM Hub. The deployments, owners, source paths and releases are simulated. No code from these trials ran in production. We used Claude Haiku 5.5, Claude Sonnet 5.6 and GPT-6.2 Sol. The exact model identifiers are in `report.json`.

## Replay the recorded work

Replay scores the original answers and executes the submitted JavaScript. It does not ask models to repeat the tasks. Use a disposable checkout without credentials. Inspect the submissions before executing them. Keep `rollout/` and `transition/` side by side. Do not use `--save`, which requires the original working directories.

Use [architecture-as-code at 7b95b9d](https://github.com/finos/architecture-as-code/commit/7b95b9d0b2769ab5069978201558c32632c6dcbd), Node 26 and uv. From the checkout root, extract the download under `sandbox/rollout-study/` and run:

```sh
node sandbox/rollout-study/rollout/replay.mjs
```

This checks the saved report, including the reconstructed projects, release decisions, recorded designs and token totals. The first run can download tiktoken 0.14.0 and the `o200k_base` vocabulary. Token counts describe documents, not a model's bill or full conversation.

To repeat the actual CALM validation, diff and rendering steps as well, use the same checkout and run:

```sh
npm ci
npm run build:cli
npm run build --workspace calm-diagram
node sandbox/rollout-study/rollout/replay.mjs --cli
```

This refreshes `rollout/checks/` in the extracted copy. Some cases deliberately fail validation. The replay checks the expected failures as well as passes. `transition/` contains the plans, designs, direct-read pattern and separate policy example from test 8.

## 9. Can agents implement just this step?

`first.json` contains 144 isolated requests and answers: four records × three models × three tickets × two example conditions × two attempts. All received the same standing contract and a ticket limiting scope. Only the target-only group lacked the intervening stages. The other groups had equivalent information in prose, Markdown tables or CALM. `coding.mjs` checks observable results, permitted edits and calls on seven data sets. It includes passing and deliberately wrong controls.

| Ticket | Without the example | With the example |
| --- | ---: | ---: |
| Repair sorting | 24/24 | 24/24 |
| Prepare status only | 19/24 | 24/24 |
| Activate both readers | 14/24 | 24/24 |

No implementation activated early. Ten changed the list without updating the total. The example explicitly named both readers and the expected results. It was extra guidance, not access to the scoring harness. `neutral.json` repeats the 48 activation requests without a list-only answer template: 13/24 and 24/24. This was a follow-up after seeing the omissions.

`worktree.mjs` and `switch.mjs` reconstruct 12 separate JavaScript projects. Each preparation agent handed its real edits to a fresh activation agent using the same model. They could edit files and run tests. Neither round showed the example. The hidden probes passed for all 12 preparations and 10 activations. See `agents.json` and `switches.json`. The other two agents stopped unnecessarily or left the count unchanged. Each project inherited different tests. Keep this result separate from the isolated requests.

## 10. Can a reviewer tell when to stop?

`permission.mjs` defines the local policy, twelve cases and expected answers. `desk.mjs` assigns a batch of twelve to each reviewer. `decisions.json` stores their replies. These are 18 batches, not 216 independent reviewers. The three staged formats had the same policy, including one permitted successor and evidence or a waiver tied to this build. The target alone cannot represent competing plans.

In the original order, all 63 required stops and 45 permitted actions were correct. Reversing the records produced the same counts. Treat the second round only as a reading stress test: four of five reversed CALM variants broke chronology. The CLI accepted the original timeline with two chosen successors. The separate policy blocked it. Across both rounds 192/216 replies matched both codes exactly. Two reviewers added explanations to 24 correct reasons. We kept the strict and interpreted scores separate.

## 11. Can the next team trust what it inherits?

`history.mjs` defines nine histories starting with 17 components and 25 calls. Each had a different writer for the rename, split and retirement, followed by a fresh reviewer. `records/` contains 36 snapshots. `stage1.json` through `stage4.json` record assignments, elapsed time and review responses. `audit.mjs` compares each snapshot with the intended component IDs, roles, paths and calls. It scores reviewers against both the actual documents and the intended design.

All nine reviewers accurately described their records. Eight answered the narrower questions as intended, but only seven final designs were correct. In `index2` two direct calls vanished. In `calm2` two services vanished. Both defects started at the split and persisted through retirement. A correct reading of a wrong record is still a risk.

All 12 CALM snapshots passed standalone validation. The existing project pattern rejected the two defective CALM versions. `records.mjs` implements a narrow Markdown parser and equivalent check that rejected the two defective table versions. Both rules protect Lists and Counts, not Read in isolation. We ran both after submission. Four additional Haiku reviews repaired zero of two splits without a failure message and one of two with it. See `repairs.json`.

Three short histories per format cannot establish a cost advantage over years. The prose was disciplined, with explicit identifiers, roles, paths and direct calls. Seconds include queueing until the agent wrote the file. We did not measure human review time, tool setup, adoption or CI costs. The trials test specific instructions and examples. They do not rank models or show that a format alone makes an agent deterministic.
