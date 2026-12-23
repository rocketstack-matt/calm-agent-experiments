# Which change is authorised?

This is an advisory example. Nothing here deploys code, writes to a Hub or grants authority. The CALM CLI checks the documents and compares two explicit pairs. A separate local program decides whether to start work, submit it for review or record a release. The distinction matters: a design can be valid, chosen and correctly implemented without being live.

## Reproduce the example

Use Node 26.15.1 and a disposable [architecture-as-code checkout at 7b95b9d](https://github.com/finos/architecture-as-code/commit/7b95b9d0b2769ab5069978201558c32632c6dcbd). Unpack the download into `sandbox/` in that checkout. Read the saved JavaScript before running it. From the checkout root:

```sh
npm ci
npm run build:cli
node sandbox/intent-lab/replay.mjs
```

The replay runs CLI 1.76.1, executes three saved implementations and one deliberately changed version in separate Node processes, and checks 27 expected decisions. It regenerates local files, including `report.json` and `proof/`. It neither calls models nor requires live services. `mapping.json` resolves the example.org requirement URLs to local schemas. `schemas/` includes the FINOS [control evaluation and deployment standards](https://github.com/finos/calm-schema/tree/100187620ff1c874d865f75b5a0422b70ddf69a4/standards), their licence and notice. These standards extend the 1.3 decorator definition. The designs and timelines use CALM 1.4.

## Follow one order

1. Read `spec.json` for the customer outcome. `ticket.json` selects one part of that outcome, one environment and one pair of moments. It pins the spec, starting source and plan. `approval.json` authorises implementation of that order only. `baseline.json` stands in for operations identifying the starting deployment. A maintenance order stays on that moment.
2. Compare `first.timeline.json` with `later.timeline.json`. Follow the predecessor from the requested destination. In this profile one immediate successor must be chosen. `controls.enter` on the destination describes the move from its sole predecessor. `entry.requirement.json` constrains intent, prerequisite, verification and recovery. The names and meanings are local conventions. They do not alter CALM.
3. For activation the existing `prepared` deployment must already identify record 2 as archived without hiding it. `readiness.json` models this check. `proof/later-diff.json` shows the two allowed additions. `direct-store.pattern.json` protects both direct reads. `target.architecture.json` carries `controls.visibility` with inputs and expected outputs. `step.json` is the short view a tool could derive for the agent after the start checks pass.
4. Compare `partial.json` and `passing.json`. Both are control evaluations of the target design. Only one candidate implements it. `release.json` is a separate decision about that build. A completed `receipt.json` must identify the correct environment, version, order and build. `after.json` must follow completion. `success.json` groups these example inputs for inspection.
5. `live.timeline.json` records the verified result. `failed.json` instead represents a failed post-deployment check. Stop and establish what actually took effect. If a release did run and the owner restores the previous design, retain the active interval and append a new moment as in `restored.timeline.json`. A cancelled proposal that never ran is different. These are alternative history examples, not automatic operations.

## What the checks establish

`documents.mjs` validates six timelines, three designs with a pattern and an intentionally incomplete architecture. `proof/incomplete-strict.json` accepts a timeline missing the required `before-work` property. `proof/bad-control.json` rejects the identical control on an architecture. The local schema check catches the omission on a moment. `proof/conflict-strict.json` accepts two chosen successors, which this policy forbids. A stricter choice is a team rule, not a CALM validity requirement.

`r11`, `s11` and `s12` contain the four application modules from test 9: preparation, complete activation and partial activation. They match the saved agent edits and starting files. `mutant` changes only the complete implementation's counting predicate. `probe.mjs` observes module imports and executes the list, total, opt-in list and archive lookup on one fixture. Import equality is a proxy for structure, not proof of runtime calls. See the separate test 9 replay for paging, sorting and additional data. These examples were selected after seeing the results. They cannot estimate the frequency of mistakes or compare models.

`replay.mjs` supplies the profile checks after validation. `report.json` lists results for constructed variations, not independent agent trials. Only the module inputs, outputs, imports and local validation are measured. The approvals, deployed baseline, dates, post-release observations, Hub IDs and deployment receipts are simulated. `phase`, `environment`, `order` and `build` inside decorator data are local extensions. `build` identifies the module sources in this example. Digests use SHA-256 over the script's ordered JSON serialization. They are identifiers, not authentication. Code and deployed source coincide here; real systems need a separate source revision, build provenance and deployment identity.

## Before using this for a release

Keep authorisation and live evidence outside agent-writable files. Verify issuers, scope, supersession, expiry and revocation. Pin the checker and referenced documents. Re-read the baseline before acting, and publish the next version only if the starting version still matches. Treat mixed rollouts and unknown observations as unresolved. Give each independently released environment its own observed position. Require an explicit separately approved recovery procedure for irreversible data changes. This exercise does not implement those operations, waiver handling or concurrency control.
