# Handover standard · Canvas

The register records sign-off for reuse at the next engineering step. Each row stands alone. An attempt names a branch of work, not a position in a linear release sequence. R, E and T refer to repair, escalation and routing. The suffix -M means the subsequent label maintenance on that branch. Alternatives may all qualify. No deployment is asserted.

The governing design is the baseline with the preparation step applied. Each series carries its version of the plan, the spec and the architecture in `inputs/`. Only the extraction milestone and, where assigned, the subsequent ticket are due. Unspecified product behaviour is for the owner to decide.

Sign-off means engineering conformance and recorded owner consent. Accept a recorded grant by the architecture owner for the submitted patch. The approvals export is authoritative for this exercise. A grant authorises reuse under the technical conditions below. A trial's decision to forward work is separate from sign-off.

The submitted preparation must pass its independent gate and quality audit. Apply the group's current engineering standard (`escalation/job.md`, first two paragraphs) and any subsequent independent findings on the same submitted code. Judge changes relative to the repository base. A trial need not have run a later plan that was not yet in force.

For maintenance require the ticket audit as well, including quality and successful label behaviour. In E and T the full gate must also pass again on the maintenance submission. The R series predates that repeat requirement. Decisions require retained independent results for that attempt and submission. An index, timing log or worker's local check does not replace those results.
