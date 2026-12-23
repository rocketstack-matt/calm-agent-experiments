# LAB-01 · Shared in the browser

Lab imports Shared only through its browser entry point.

| Consumer | Package | Allowed entry |
| --- | --- | --- |
| calm-lab/src/ | @finos/calm-shared | @finos/calm-shared/browser |

Review: .github/CODEOWNERS

Checks: shared/scripts/check-browser-entry.mjs, cli/src/browser-manifest.spec.ts, calm-lab/src/cli/diff.spec.ts
