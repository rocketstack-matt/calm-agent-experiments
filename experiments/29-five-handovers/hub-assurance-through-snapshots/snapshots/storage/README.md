# Snapshot storage acceptance

HTTP-only replay for `hub-extensions/5`. It uses the intent, spec and save/ownership controls in `../design`,
the wire contract in `../contracts/spec.md`, and the retained review contract. The harness follows the
`review/companion` capture layout, but has its own probes, IDs, SSE fixtures and disposable data. It does not
read implementation sources, patch artifacts, or install or build a target.

## Replay

From the repository root on Linux, using the existing Python (3.11+), Node 26 and Java 21 tools:

```sh
A="$PWD/.amp/in/orb-backup/assurance"
S="$A/snapshots/storage"
TARGET="$A/snapshots/reference/lab" ASSIGNMENT="$A/snapshots/design/5-snapshots.spec.json" \
  python3 -B "$S/evaluate.py" --suite all
```

`--suite public` (default) and `--suite private` run independently. `node "$S/public-storage.mjs"` and
`node "$S/private-storage.mjs"` use the same wrapper. `TARGET` and `ASSIGNMENT` override `--target` and
`--assignment`; the example shows their defaults. The assignment can instead be the collector's `job.json`.
`HUB_RUNTIME` overrides `TARGET/calm-hub/target/quarkus-app`; `JAVA_HOME` defaults to `assurance/alder/toolchain/jdk`.
Use an already packaged local proxy-auth Hub with the CALM 1.2 release schema. No UI build is needed.

The wrapper limits its process tree to two available CPUs and runs suites in sequence. Hub and both fake
providers bind ephemeral IPv4 loopback ports. A suite first creates a namespace, removes wildcard access and
grants two writers and one reader with auth off and no external extensions. All substantive probes then use
proxy auth, including an outsider and an anonymous caller. Restarts reuse only that suite's Nitrite database.
Temporary working directories, signing keys and databases are removed on exit. No credentials, request headers
or assertions are captured. All users and content are synthetic.

## What is checked

| Suite | Observations |
|---|---|
| `public-storage` | Genuine chat proposal through Hub, validation without a write, review default, reviewed saves on mapped and unnamed numbers, retained IDs/headers/content, explicit opt-in, permission denial, first snapshot and named metadata. |
| `private-storage` | Provider-less browsing, invalid operator setting, no selection, wrong and switched providers, read-only, rollback, caller grants, malformed requests, missing resources/base, schema and size limits, audit, canonical locations, review retargeting, replacement and explicit publication. |
| `private-storage` continued | Slot selection and concurrent creators, reuse of the exact owned base, follow-up chat context, other conversations/extensions, before/after and undo including invalid or oversized prior documents, interference via a normal named write or reviewed save, retained releases, versions and metadata after restart. |

As required by `../../review/platform/README.md`, IDs are compared as decimal strings even when a listing
returns integers. Only **named version** metadata is required. Unnamed writes are verified by numeric GET,
version list, catalogue, Location, audit and subsequent operations, not by adding a metadata route. There
are no dependencies on metadata PATCH, detailed version lists, archive filters, typed IDs or Last-Modified.
Review requests supply the existing title and description, as a user choosing to keep them would do.

`results/<suite>-latest.txt` points at the most recent normal run, not necessarily a pass. The UUID directory
contains `raw.json` (requests, replies, provider observations, timing and audit lines), `hub-logs.json` (selected
startup, shutdown and audit diagnostics), and `report.json` (actual/expected rows and hashes). Each invocation
creates an `evaluation-<uuid>.json`. The wrapper checks the run ID, paths, assignment bytes, full runtime inventory,
scripts, case manifest, evidence hashes, summary, exact IDs and exit status. Missing, duplicate and failed cases
reject the run. IDs include setup, completion and integrity checks. `binding.reference` is the **contract**
revision, not an assertion that every tested artifact came from it. The runtime hashes identify what ran.
Keep private scripts, results and IDs out of public packets; retain only `public-storage` in a public case manifest.

## Calibration, 25 December 2026

Node 26.15.1, Python 3.13.5, Java 21.0.13.1. The supplied snapshot lab's proposal endpoint, mapping service and
proposal stamp source matched `13dbf62107b3e85d201e493af7ba9a507c27a928` by byte comparison. I used the existing
build, not a rebuild. Runtime inventory SHA-256: `284dc0654d0a4cd8acb71518979f39d56f4592ac59b255f08fab960a4d2d57c3`.

| Run in `results/` | Outcome |
|---|---|
| `evaluation-dcde5bac-744f-4cb3-b180-d9ea7519ac1e.json` | Both accepted. Public 45/45, private 264/264. 38 + 209 Hub requests, 2 + 2 provider calls. No missing/extra IDs. |
| `evaluation-237a93a1-6920-42a4-8a05-ae745b6c14cd.json` | Direct public entry point accepted, 45/45. |
| `evaluation-f1ea6454-cef3-4754-83ba-d6e9b4595148.json` | Prior `812cc00f70021ae6c60fdfbfaa366626fd4c2a5f` rejected. Public 25 passed, 4 failed, 16 missing: apply was 404, unnamed save 409, no new version. Private 20 passed, 2 failed, 242 missing: Quarkus rejected the new setting even for `snapshot`. Missing checks were not exercised. |
| `private-storage-4583c50c-6b75-4c7c-bc64-f772175a1f5b/intervention.json` | Fault detected: 260/264 passed. The 409 check still passed; the prior content, next `before`, and preservation of content and metadata failed. |

Reproduce the negative controls from the same shell. The first command **must return 1**. The second, for
this orb's CPU set, returns 0 only when the private probe detects the intended extra write. It uses the
snapshot lab and binds its own script as the assignment. It makes a real additional named write to the
disposable database immediately after a correct undo refusal, without changing a reply. That request is in
`intervention.json`; it does not update the latest pointers.

```sh
TARGET="$A/review/reference/lab" python3 -B "$S/evaluate.py" --suite all
taskset -c 0,1 node "$S/interference-control.mjs"
```

Earlier runs before the ID freeze were deliberately not accepted. The first private calibration expected only
the original release and owned snapshot, omitting the earlier reviewed snapshot. The final probe explicitly
publishes that reviewed slot, verifies retirement and immutability, and includes the later release in its
inventory. The final case lists were frozen from complete passing observations, then rerun under the wrapper.

## Limits

- Two real writers overlap at the HTTP client and must get separate, correct versions. In the combined run
  Blair got `1.1.0-SNAPSHOT` and Alice `1.2.0-SNAPSHOT`. The black box cannot force an internal collision,
  establish which retry branch ran, or prove the three-conflict limit or atomicity against every timing.
- Audit is observed through structured log lines and persistence warnings. There is no audit query API here;
  database retention of audit entries across restart is not independently established. No metadata-only edit
  is simulated. The narrower replay platform was accounted for but not run against a submission.
- This checks standalone Nitrite, not Mongo, GitHub, production authentication or deployment. It does not
  certify packaging. Browser opt-out, exact sharing/turn eligibility, latest-only Undo placement, pending or
  lost responses, comparisons, badges and resizing require the separate UI replay. The API receives a
  caller-supplied before document and conversation, not a signed transcript or a server-maintained undo stack.
