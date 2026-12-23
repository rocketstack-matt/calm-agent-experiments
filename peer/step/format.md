# Change intent decorator standard

A [change intent](change-intent.decorator.standard.json) describes one proposed step against an existing
architecture. It links the specification to the parts of the design that can change. The next architecture
need not exist yet. A team can review the decorator separately from the architecture.

Version 1.0 extends the [CALM 1.4 decorator](https://calm.finos.org/release/1.4/meta/decorators.json). It covers changes to existing
nodes and new direct connections between them. It does not describe new nodes, removals or replacements.

## Choose one step

| `data.intent` | Meaning |
| --- | --- |
| `maintain` | Keep the design in place. Do not add connections. |
| `prepare` | Prepare for a later change without switching consumers to the new behaviour. |
| `activate` | Switch consumers to the specified behaviour. |

The [examples](examples/) use the same architecture and specification. Preparation checks archive status
but leaves all three records visible. Activation changes both readers. The list then shows two records
and the total must be two.

## Describe the scope

Use `type: change-intent`, `target-type: ["architecture"]` and one `target` path or URL. Resolve relative
references from the decorator. `applies-to` indexes the existing IDs in `modify` and `preserve`. It does
not give permission to edit every element it names.

| Required field in `data` | Meaning |
| --- | --- |
| `baseline-sha256` | Digest of the architecture at `target` |
| `spec` | Specification `id`, `uri`, `sha256` and one or more `clauses`. Use the specification's own clause identifiers. |
| `intent` | One step: `maintain`, `prepare` or `activate` |
| `environment` | Where this step applies |
| `modify` | IDs of the nodes whose implementation can change |
| `preserve` | IDs of the relationships that must stay unchanged |
| `add` | New CALM `connects` relationships, including their IDs and endpoints |
| `requires` | IDs of prerequisites to check before starting. An empty array means none. |
| `verify` | A control key on the architecture, `control`, and a worked example with inputs `given` and expected outputs `expect` |

Use `[]` when there are no protected relationships or additions. An omitted element is outside the scope
of this change. Keep approval, [control evaluations](../control-evaluation/) and [deployment records](../deployment/)
separate. The decorator does not establish that a prerequisite is met or a change is live.

## Check the references

JSON Schema checks the shape of the document. A tool that uses the intent must also:

1. Compare both SHA-256 digests with the exact bytes of the referenced files, before parsing. Stop for
   review if either differs. Check that the spec ID and clauses identify the agreed step.
2. Resolve each existing ID to one element of the specified kind. Check that `applies-to` is the union
   of `modify` and `preserve` and that `verify.control` names an architecture control.
3. Check that each new relationship has an unused ID, starts at a node in `modify` and ends at an
   existing node. Resolve any named interfaces on their respective nodes.
4. Check prerequisites independently for the selected environment. Test the implementation against the
   worked example. The schema cannot establish that a proposed list of changes is complete.
