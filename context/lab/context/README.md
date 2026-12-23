# CALM context from a Git diff

Use this standalone prototype to **suggest where to start a review**. The shortlist can omit a necessary decision even when there are no warnings. It cannot approve changes, check compliance or tell an agent what to ignore. It is separate from the released CALM CLI.

## Try a real change

Use a full [architecture-as-code checkout at 7b95b9d](https://github.com/finos/architecture-as-code/commit/7b95b9d0b2769ab5069978201558c32632c6dcbd), Git, Node 26 with the root `npm ci` dependencies (Ajv and `@finos/calm-schema`), and JDK 21 on PATH. Extract `context.tar.gz` under that checkout so Node can find those packages. Run from the repository root:

```sh
mkdir -p sandbox/context
tar -xzf context.tar.gz -C sandbox/context
d=$PWD/sandbox/context/lab/context
"$d/calm" context --diff 0b71489762^..0b71489762
"$d/calm" context --diff 0b71489762^..0b71489762 --json
```

The sample is [Hub #3877](https://github.com/finos/architecture-as-code/commit/0b7148976269749d845076ed6b8750868206a559). A file in GitHub storage matches `github`. The `store-uses-github` relationship leads back to `store`, so D4 (preserve path and variant) reaches the reviewer. The code for the agent interface also brings in D6. Three more decisions, one unmapped file and two missing tests illustrate the cost of broad matches and of applying a later map to older code.

Replace the range with `HEAD^..HEAD` or any two local commit or tree references. Use `--mapping path/to/my.decorator.json` for a different compatible local mapping. No implicit network fetch, working tree edits or component hint. A successful lookup returns status 0 even if incomplete. Invalid input returns 2. Read `--json` for every match, warning and available test path. Tests are suggestions only. The CLI prints at most three warnings in text mode.

## What CALM supplies and what we added

`hub.architecture.json` is the unchanged research proposal: 15 nodes, 24 directed calls and 18 live decisions (D7 retired). It uses CALM 1.4 node controls, with local conventions for state and rule IDs. In this profile a `connects` relationship runs from caller to dependency. This is not a general CALM interpreter or a record of past FINOS policy.

`hub.decorator.json` uses the [CALM decorator envelope](https://github.com/finos/calm-schema/blob/100187620ff1c874d865f75b5a0422b70ddf69a4/schema/decorators.json#L35-L54). `target` identifies the architecture. `applies-to` names its nodes. `binding.schema.json` defines the **experimental** `source-binding` type and payload. The example.org schema identifier is local, not a published standard. The loader checks the base and extension schemas, architecture byte digest, node coverage and relationship endpoints. `revision` records the source snapshot used to author the map. It does not block comparisons with other revisions or guarantee the map is current.

1. Git provides changed Hub production Java paths and line ranges. A move is a deletion and an addition. Other files contribute only to the outside-scope count.
2. File globs below `data.root` and method names within file globs identify owners. `JavaFacts.java` parses both sides with javac, without compilation, symbol resolution or annotation processing. It includes identifiers across touched methods and on edited lines, excluding imports, strings and comments. A reference can suggest a node without making it an owner.
3. Walk one incoming edge from owners only. Include live rules of all matched nodes. Do not expand an unknown file to the whole book. Warn about unowned files, missing tests, parsing and empty output. The tests are paths relative to the repo root.

Inline node metadata would suit a single stable implementation. A separate decorator lets different repositories and languages map the same design without rewriting it for each move. A generated symbol index can check names and find callers, but it cannot decide which behaviour a team intends to preserve. For a pilot, let maintainers own the decisions, let code owners bind critical operations and tests, and have CI flag stale IDs, unresolved bindings and moves for review. Keep generated indexes disposable. Never use an unreviewed change to weaken its own checks.

## Replay the two tests

`design.md` and `frozen.sha256` record the selection plan and fixed inputs. `test.mjs` checks the command and error paths. `replay.mjs` checks the hashes, first-parent sample, expected sets, exact saved output and reference token counts. Full replay uses `uv` with `tiktoken==0.14.0` and needs its package and o200k_base encoding cached or downloadable. The shortcut uses saved outputs and needs no Python. Neither needs model access. Use the same Node and Java versions for byte comparisons.

```sh
node "$d/test.mjs"
node "$d/replay.mjs" --scores-only
node "$d/replay.mjs"
```

- **Do callers help on other commits?** `commits.txt` lists 20 earlier Hub commits outside the prior lookup study. Two agents independently proposed minimum sets (`one.json`, Astra, and `two.json`, Sol) and agreed exactly on 8. They saw code and decision text, not the tool output. We count a rule if either asked for it. File matches covered all requested decisions on 2/17 relevant commits, Java syntax on 6/17, adding callers on 11/17. The prototype found 54/61 requested occurrences among 158 suggestions. On the intersection it found 37/40, completing 9/12. These judgements are not maintainer labels or claims about historical defects.
- **Can it distinguish new edits in familiar code?** A third agent (Astra) authored 12 previously unseen single edits with a target or no target (`fresh.json`). The prototype found 8/9 targets, suggested rules for all three unrelated edits and returned 62 suggestions beyond the targets. The narrow targets are not exhaustive. Do not pool the two samples or read these as coding accuracy.
- **Does the entire response save context?** `predictions.json` holds the raw outputs before scoring, `sizes.json` the token counts and `report.json` the joined evidence. On history, rule text alone cost 4,877 tokens. With provenance, tests and warnings it cost 10,210, versus 11,020 for printing all 18 rules on each change without that overhead. The fresh equivalents are 2,312, 4,701 and 6,612. These are sums, not billing measurements. The full-book comparison is compact text, not raw JSON.

## Optional independent checks

Strict validation checks the architecture, not the Java mapping. With a built CLI, compare `validation.json` with `node cli/dist/index.js validate -a "$d/hub.architecture.json" --strict -o sandbox/context/validation.json`. The separate extension validation runs whenever the prototype loads the map.

For the Java check, use a disposable checkout at the pin, inspect the fixtures, and build the Hub server classes and Quarkus libraries first (`./mvnw -pl calm-hub -am -Pserver-only -DskipTests package`). Run `node "$d/probe.mjs"`. Each synthetic edit compiles independently against the built classes. Only F04 also has a behavioural probe, added after scoring. It exercises the real resource and resolver and intercepts the service call. With no path, both versions pass `v1`. With path `team`, the edited version drops `v1`. The lookup suggested seven rules without D4 or any warning. No live GitHub request or HTTP integration test is involved. This is a constructed counterexample, not an upstream incident.
