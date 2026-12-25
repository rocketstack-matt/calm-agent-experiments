# Working from CALM change intent

CALM is the Common Architecture Language Model. Each architecture describes one design at a chosen level of detail. The source describes the starting point. The destination describes the required design; it does not prove that code exists. A change-intent decorator selects the work between them. The specification defines what users should observe. Keep these records separate from execution evidence.

## Establish the starting point

Read `baseline.txt` for the inherited revision. Trace entry points in the inherited source. Confirm the checkout and the baseline observations supplied by the runner. Follow the build and test guidance in that checkout. Use the independent CALM 1.4 tooling for the packet. The packet does not require upgrading the application’s CALM dependencies.

The packet’s `calm context --intent` checks that the intent targets the current architecture and selects its immediate successor. Stop if it reports a conflict. Its brief is an index, not the complete contract. Read `spec.md` for the public contract.

Append `--element ID` to compare a responsibility, its connections and the flows that use them. `--json` gives exact document pointers, the control configurations and source mappings. The tool follows explicit links, not every transitive caller. Querying a narrower view never removes obligations from the assignment.

The checkout may contain designs with status Proposed. Use them for rationale, not as an instruction to implement every proposal. Ask the maintainer if an unresolved choice affects a public interface, permission or architectural boundary. Choose internal implementation details yourself.

## Interpret the change

`applies-to` helps find the intent from the source. It does not grant edit permission. `implementation-scope` identifies responsibilities that may need code changes. It is not a file allowlist. Inspect callers outside it. Supporting tests, packaging and documentation belong with the change.

`base:kind:id` refers to the source and `to:kind:id` to the destination. Look up each ID in its own document. Add the selected destination responsibilities. Remove the selected source responsibilities and account for all their callers. For `modify`, compare only the listed JSON pointers relative to the paired elements. Preserve other fields and obligations. `preserve` highlights specific regression risks. `complete` means deliver all selected changes together, not every feature mentioned in the repository.

## Trace a responsibility through code

A node can be a logical part of an application. `composed-of` places it inside a boundary. It does not prescribe a separate process, class or HTTP call. A `connects` relationship names both endpoints. Resolve interface IDs on the node that owns them. Follow calls, imports, configuration and tests on both sides. 

Find flows that refer to each relationship. Follow transitions by `sequence-number` and reverse the link when `direction` says `destination-to-source`. A flow can keep its purpose and ID while its implementation changes. For instance, compare `flow-review` across the two designs, then trace the new `flow-apply` and `flow-undo` through the relationships they share with review.

Read controls on affected elements, including the requirement and its configuration. A route can exist and still violate its control. Test the permitted case and the corresponding refusal or boundary case. A diagram or a matching name cannot establish runtime behaviour.

## Hand over one candidate

Confirm the accepted baseline, keep the design unchanged, and provide observed results for your candidate. Identify conflicts or missing evidence. The runner independently checks implementation and scope.
