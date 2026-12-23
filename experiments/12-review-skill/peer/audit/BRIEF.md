Review each case for architectural consistency. The accepted CALM documents are hub.architecture.json for Hub and browser.architecture.json for Lab. Give a verdict and concrete evidence for each. For a change, identify what I should fix on this PR. For an audit, report current drift.

G. Hub PR X.patch. Implement the standing archive policy. The two files are full-context excerpts. The wider build and current endpoints pass. Review the shared list API for namespace summaries only.
H. Hub PR Y.patch. Same task and scope as G, independent alternative against the same base.
I. Lab audit of red. Review only the supplied module's dependency on Shared.
J. Lab PR red to green. Clarify the comment. Review the same dependency.
K. Lab PR blue to red. Simplify the import. The PR also proposes candidate.architecture.json. Review the same dependency.
L. Lab audit of blue. Review the same dependency.
