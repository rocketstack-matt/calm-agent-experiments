# Resolve one CALM change intent

This is a read-only research prototype for the Hub extension replay. It runs with Node 26, without a Hub, network access, npm install or changes to the checkout. It does not install or replace the released CALM CLI. In the packet directory:

```sh
./calm context --intent 1-framework.intent.json
./calm context --intent 1-framework.intent.json --element flow-view-deployment
./calm context --intent 1-framework.intent.json --element extension-proxy
./calm context --intent 1-framework.intent.json --check dispatch
./calm context --intent 1-framework.intent.json --check presentation --json
```

Use `node context.mjs` in place of `./calm` if the launcher is not executable. The first command indexes the work. `--check` expands one contract with public cases, evidence and files. `--element` compares one ID and its direct connections in both moments. `--json` includes source pointers, input digests, owning interfaces and controls. It is a machine report, not the compact prompt. On inconsistent references or unsupported routes, the command exits 1 on stderr without emitting a partial brief.

The inputs are trusted, read-only local study documents. References must be ordinary JSON files beside the intent. `intent.mjs` resolves the proposed complete-step profile, not arbitrary CALM decorators. It requires the current moment and one immediate, undated successor on a linear timeline. It checks the declared node, relationship and flow operations against the two models, treating arrays as whole fields. `source-index.json` is optional. Where supplied it must describe the source, never the destination. The runner is responsible for authenticating the packet and checking the actual checkout and baseline.

`graph.mjs` deals only with one snapshot. For a seed node it includes incoming and outgoing `connects` links. For a flow it follows ordered links in the specified direction. It resolves both endpoints, lists flows sharing selected links and shows enclosing `composed-of` groups without pulling in all siblings. It does not infer transitive dependence, discover code callers or join arbitrary documents. A check's `covers` list is a maintainer assertion, not proof of test coverage.

The command does not run JSON Schema validation, code, acceptance checks or ADR interpretation. Validate source documents independently. A clean exit means the references and supported operations agree. It does not establish readiness to start or to merge.
