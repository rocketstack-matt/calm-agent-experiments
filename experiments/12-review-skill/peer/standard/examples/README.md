# Change intent examples

Both examples target the [archive architecture](inputs/archive.architecture.json) and refer to clauses in
the [specification](inputs/spec.json) by JSON Pointer fragment. The digests include whitespace and line endings.

| Decorator | Change | Expected result with record 2 archived |
| --- | --- | --- |
| [Prepare](prepare.decorator.json) | Check the archive service without changing its consumers | The service identifies record 2. The list and total still include it. |
| [Activate](activate.decorator.json) | After `verified-status`, connect Lists and Counts to Archive | The default list contains 1 and 3, the total is 2 and the explicit request still returns all three. |

Here `verified-status` means an independent check of archive status on the prepared build in the pilot
environment. The prepare decorator alone does not satisfy it.
