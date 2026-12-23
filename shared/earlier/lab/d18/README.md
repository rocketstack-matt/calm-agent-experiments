# D18: Can the next caller silently omit the archive flag?

We ran 12 fresh coding agents. Each had the same historical repository, including a previous agent’s staged implementation. The two factors were **how we recorded the decisions** and **whether those decisions included the new rule about future callers**. We tested the code outside each agent’s checkout. These were local alternatives to a real change, not changes to FINOS.

All 12 passed the same 105 HTTP checks, both before and after integration with later code. None lost the flag silently on the paged example. Five marked it and seven rejected the old call at compile time. A second, unpaged example lost the flag in eight designs. Both examples worked unchanged in 3/6 designs with D18 and 0/6 without it. That comparison was exploratory, with one observation per combination. See [the report](report.json) and [the caller evidence](callers.json).

## 1. Hold the inherited work constant

The [previous study](../field/README.md) paired agents. Different pairs inherited different code. Here we used [25c5f14b](https://github.com/finos/architecture-as-code/commit/25c5f14b3781e5cdb12a725b27cac5e7209d700b) and exactly [one first-round patch](../field/t06-r1.patch) throughout. It came from Sol with full CALM. Its original follow-up passed the current routes but silently lost the flag on a copied paged call. This was a deliberate choice for a replay, not a random sample. The inherited patch already passed the first 71 HTTP checks and 83 of the 105 final checks.

The task follows [#3957](https://github.com/finos/architecture-as-code/commit/5d48f10049f9ea59766d2055c34c142219f5c580): mark archived records when requested, keep the previous MCP discovery behaviour and fix numeric ID ordering. The agents got the entire tree. They chose the design, files, documentation and tests. We used separate checkout directories on one XXLarge orb, not separate machines. Agents had local tools, Java 21 and cached Maven dependencies. Instructions limited them to their own working trees, with no history, outside sources or remote work. No time, cost or output-size comparison.

## 2. Vary one decision in each matched pair

`allocation.json` records the 12 assignments and digests of the inherited patch, briefs, direction, paged example and HTTP probe. The IDs here are local to this experiment. For each of Claude Haiku 5.5, Claude Sonnet 5.6 and GPT-6.2 Sol there were four independent agents: full indexed Markdown or full CALM, each with and without D18. We supplied no extra source checker, selected excerpts, model feedback or previous conversation. Every agent retained the normal repository guides and received an instruction to read the standing direction. We did not measure attention or how much the agent retained.

`tNN-r2.txt` contains the brief. Only the direction filename changes between formats. `setup.mjs` checks the digests, parses both representations, verifies their graphs agree and verifies that removing D18 makes the two editions equivalent. `without` already contains the visibility rules, transport exceptions and the retirement of D7. It does **not** mean no guidance. `with` adds the following to the REST entry:

> A new paged namespace list using NamespaceResourceSummary must inherit archive marking from the shared list policy or require an explicit choice at compile time. An old call must never silently include an unmarked archived row. Check: NextList.java.

These are proposed directions based on the known historical change. The two documents share a candidate revision label. The CALM CLI at [7b95b9d](https://github.com/finos/architecture-as-code/commit/7b95b9d0b2769ab5069978201558c32632c6dcbd) validated both 1.4 documents in strict mode. The diff identifies `rest` as the only modified node. This checks the model. The Java checks test the implementation.

## 3. Measure existing and future callers separately

`capture.mjs` saved a cumulative patch against the original parent, its digest, changed files, and, when the index was untouched, the files changed relative to the inherited patch. Apply only `tNN-r2.patch`. The local log is the last agent test run, not the score.

- **Existing behaviour:** `score.mjs` reapplies each patch to a clean parent, checks the staged bytes, packages the standalone server, compiles integration tests, and runs `probe.mjs` on real HTTP endpoints against a fresh Nitrite database. `suite.mjs` independently runs the same focused Maven selection plus changed unit test classes. A current pass requires the integration build, all 105 HTTP assertions and the focused suite. We count submissions, not 105 independent experiments.
- **Primary extension test:** `NextList.java` was fixed before these runs. It copies the [old paged helper call](https://github.com/finos/architecture-as-code/blob/25c5f14b3781e5cdb12a725b27cac5e7209d700b/calm-hub/src/main/java/org/finos/calm/resources/ArchitectureResource.java#L125-L129). D18 named the file but agents did not receive the fixture. `next-list.mjs` builds the submitted helper and summary first. It then compiles this caller. Only a diagnostic at the old invocation counts as a compile stop. A stop means migration is necessary. It need not mean the replacement forces the correct behaviour. For calls that compile, we read actual JSON-B output for three in-memory rows, ID 2 archived. With two results, ordinary requests must give unmarked IDs 1 and 3. Inclusive requests must give IDs 1 and 2. ID 1 stays unmarked. `automatic` means ID 2 has `archived: true`. `silent` means the field is absent. Original D18 allows `automatic` and `compile`. `eligible` in the report requires a current pass as well.
- **Later production code:** `carry.mjs` combines each submitted production Java tree with the net change of 27 first-parent commits affecting 50 files through [96ca47e](https://github.com/finos/architecture-as-code/commit/96ca47ef58b41677608c463ffb9d096530e09588). The common ancestor is the merged solution, not the earlier starting point. We rebuilt the resulting server and repeated the same 105 HTTP checks. No repairs, intervening snapshots, test merges, docs merges or later unit runs. Only the archive checks are scored.

## 4. Look outside the rule

These follow-ups do **not** change the primary test or score.

1. `NextUnpaged.java` copies the [standards list](https://github.com/finos/architecture-as-code/blob/25c5f14b3781e5cdb12a725b27cac5e7209d700b/calm-hub/src/main/java/org/finos/calm/resources/StandardResource.java#L73-L78). It uses the same summary type but returns all three rows on inclusion. `callers.json` records both outcomes and compiler or JSON evidence. `original-callers.json` repeats both checks against the previous 18 designs. Their original paged scores must match exactly. Both fixtures distinguish the parent (silent) and the merged implementation (automatic).
2. `migrate.mjs` takes the submissions that rejected the old paged call. We reused each submitted architecture resource’s new expression, substituting the fixture’s request, archived IDs and in-memory rows. Where a call took an explicit marking function we also substituted a function that leaves the row unchanged. [All seven migrations worked](migrations.json). All three substitutes compiled but lost the flag. On the one unpaged compiler stop, [changing the argument type alone](unpaged-migration.json) also lost the flag. Switching from `visible` to `marked` restored it. These deliberate mistakes do not measure how often a future agent would make them.
3. `proposal.mjs` replaces D18 with a stronger **unseen** revision: both old calls must keep working and mark archived rows automatically. The CALM control has project-specific `checks` and `accept` fields. The equivalent guide has a table. `policy.mjs` reads both and checks the saved results against them. It also tests missing evidence and a single silent neighbour. It does not execute commands from a document. Re-scoring says which designs a reviewer would query. It does not say how agents would have behaved with that instruction.

There is one run per model, format and decision. Do not treat a difference as a causal estimate or evidence about long-term rates, maximum change size or model rankings. Both probes emulate a copied call with a real helper, not another agent or a production defect. We did not test live MongoDB or GitHub storage, Docker integration suites, all roles or routes, or UI behaviour.

The Sol comparison illustrates why the old failures are not a control group. [Step 9](../field/t06-r2.txt) and [step 10](t06-r2.txt) gave t06 identical briefs, the same starting patch and the same CALM decisions without D18. Only the architecture revision number changed. The [earlier patch](../field/t06-r2.patch) kept the old paged helper. The [new patch](t06-r2.patch) required a marking function. The old call went from a silent omission to a compiler stop without adding D18.

## 5. Separate test environment failures from the score

The optional suites differ by agent and do not affect the comparison. `TestDomainResourceShould` expects port 8081. See the [unchanged parent on another port](../field/parent-port.txt) and [the t01 rerun on 8081](t01-port.txt). All six isolated port checks passed. Four agents reported memory problems on wider runs. A fifth stopped a slow run. A Maven success that ran zero tests after a heap error did not count.

We applied the captured patches again and ran `Test*` on isolated loopback devices with 3 GB heaps. [t02](t02-wide.txt), [t05](t05-wide.txt), [t08](t08-wide.txt), [t10](t10-wide.txt) and [t11](t11-wide.txt) all finished with zero failures and errors, and ten skips each. The [first t08 rerun](t08-first-wide.txt) ran out of [JVM code cache](t08-codecache.txt). The [affected class](t08-recheck.txt) passed alone. We used a 512 MB code cache and four processors for the final t02, t08 and t10 reruns. To repeat one of those on Linux, with network namespaces and `ip` available, use `_JAVA_OPTIONS='-XX:ReservedCodeCacheSize=512m -XX:ActiveProcessorCount=4' bash "$d/port.sh" "$work" t08 'Test*'` on a disposable copy of the archive. The script writes the result next to the patch.

## Reproduce from saved submissions

Use the environment and clean `work/template` in [the previous study](../field/README.md). Keep `lab/d18`, `lab/field` and `lab/hub` together. Use a disposable Linux checkout with the full history, a warmed Maven cache, Node 26, JDK 21 with English diagnostics, and set `app` to the unmodified parent’s packaged `calm-hub/target/quarkus-app` directory. Inspect the patches before running them. From the tools repository root:

```sh
set -eo pipefail
d="$lab/d18"
node "$d/setup.mjs"
node "$d/policy.mjs" | cmp - "$d/policy.json"
node "$d/report.mjs" | cmp - "$d/report.json"
node "$d/next-list.mjs" "$work" "$app" | cmp - "$d/callers.json"
node "$d/next-list.mjs" "$work" "$app" --previous | cmp - "$d/original-callers.json"
node "$d/migrate.mjs" "$work" "$app" | cmp - "$d/migrations.json"
node "$d/unpaged-migration.mjs" "$work" "$app" | cmp - "$d/unpaged-migration.json"
for id in t{01..12}; do
  node "$d/score.mjs" "$work" "$id-r2"
  node "$d/suite.mjs" "$work" "$id"
  node "$d/carry.mjs" "$work" "$id"
done
```

To repeat strict validation, build the pinned CLI and run `node cli/dist/index.js validate -a "$d/with.architecture.json" --strict` for each of `without`, `with` and `proposal`. Run `node cli/dist/index.js diff -a "$d/without.architecture.json" -b "$d/with.architecture.json"` to inspect the decision. The exact agent responses are not reproducible by re-prompting. The captured code and independent verdicts are the record.
