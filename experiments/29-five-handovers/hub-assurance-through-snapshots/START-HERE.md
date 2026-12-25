# Extensions assurance replay: second verifier

Start with `v2/summary.json`. The first three counts for each handover are passed, failed and missing observations under the original verifier. Compare them with `regrade`. No agent edited the candidates. `gate` concerns the 123 observations and build conditions only. See `decision` for progression. A passing control evaluation does not cancel a discrepancy in the independent suite.

The original `README.md`, `summary.json`, `contents.sha256`, `scores/` and version-one instruments are unchanged. `v2/runs/98b7b7e17c0f4b94b7589fd4d69712c9/<name>/execution.json` links back to the earlier handover. Each regrade has its own evaluation records for the seven controls and a verdict covering those and the six bespoke obligations. `decision.json` links to the private results. The regrade records describe evaluation, not a second charge for the original assignment.

## Reproduce the comparison without running any candidate

From the extracted root, run these commands with Python 3.11 or newer. The final command additionally needs Node 26 with Ajv 8 and ajv-formats 3.

```sh
sha256sum -c --quiet regrade.sha256
python3 -B replay.py
python3 -B v2/audit.py 98b7b7e17c0f4b94b7589fd4d69712c9
node v2/records.cjs 98b7b7e17c0f4b94b7589fd4d69712c9 --verify
```

`collect.py` ran fresh probes on the original compiled applications and UI, including a fresh offline installation of each saved CLI tarball. Source trees, tools, caches, JARs and databases are not bundled. Build and repository test statuses come from the original clean exports. The separate MCP output comparison uses the original private result with the matching JAR. The more tolerant history reader ran again on the reference and the two repaired candidates. Its clock check still requires the original timestamps. The raw rows show what was missing and which other reads worked.

## What changed in the verifier

- Each collector emits a run, probe and job binding with its readings. The job covers the candidate, packages, UI, inputs and harness. The runner checks build identity before and after and records the output digest. `challenges.json` includes cross-build storage substitution with a recalculated file hash. This protects against accidentally reusing evidence. It is not a remote attestation or a defence against a malicious runner.
- The browser demonstrates the old link filters two records and the ordinary view shows both. URL spelling is irrelevant. `ownership.py` follows compiled calls and registration handlers rather than matching the spelling of the Java class. This is bounded static analysis for the observed Java and Vert.x interfaces. The runtime budget test still applies. `owner-work/blind.json` shows what the verifier observed on the two independent dispatch variants in `blind/`.
- The shared client, its exports and the browser command registry now map to their CLI responsibilities. Other unknown shared paths still block. The broad wave-one intent already selected the whole set without a diff, so this says nothing about selecting a minimal subset on arbitrary changes.

## What is ready for later waves

`v2/transitions.json` compares the controls on all six design snapshots, including the changed save policy as well as the retained user grant in the last step. This is design coverage, not implementation coverage. The manually bound relationship obligations are additional to this list.

`lenses/` contains the prospective packet, staged prerequisite patches and checks, plus historical calibration only. `meaning/` uses the existing provider trials to check arrow direction and identity. `reference/` exercises the historical Hub. No history has been reset to that answer. A private result must not be handed to a coding agent as repair feedback. Settle the public contract first and preserve the original scoring.
