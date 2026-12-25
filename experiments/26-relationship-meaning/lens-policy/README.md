# What does a valid Layers arrow mean?

All four eligible wave-two providers returned valid replies to every example. All four diverged from historical Hub. A response schema can check the graph fields. To check who serves whom, compare the input and output of the same request.

Open `compare.html` offline for three worked examples. Run `node replay.mjs` with Node 26 to reproduce the decisions from the captured replies, including checks for altered or missing evidence. No Hub, network or installed packages are needed. `node replay.mjs --schemas` also revalidates the documents with Ajv 8 and ajv-formats if available. The default run uses the recorded schema verdicts. `sha256sum -c policy.sha256` verifies the supplied policy inputs. These hashes detect changes relative to this copy, not who produced it.

| Packaged Layers provider | Valid responses | Examples matching Hub |
| --- | ---: | ---: |
| Historical reference, 47b21ce1b | 16 | 16 |
| E, Sonnet 5.6, spec | 16 | 13 |
| C, Sonnet 5.6, spec and CALM | 16 | 13 |
| A, GPT-6.1 Sol, spec | 16 | 2 |
| F, GPT-6.1 Sol, spec and CALM | 16 | 2 |

Both Sonnet providers labelled the relationship to a data asset as Serving when the asset was the source, in both views. Both Sol providers matched only the two removal cases. They kept call direction for Serving, misclassified assets and omitted Composition and Assignment in the layered examples. All four treated a database as a data object rather than infrastructure when choosing the relationship. One example can produce several findings. Count distinct failed case IDs, not findings. Several cases probe one rule.

## Trace one finding

1. In `layers.spec.json`, `cases.call-layered.given` supplies a CALM architecture. `lookup` connects `quote` to `rates`. The expected Serving edge starts at `rates` and ends at `quote`. Reversing the call must reverse that result. Removing it must remove the edge but leave the two services visible.
2. In `hub.architecture.json`, find `proxy-to-ea-layers`. Its `layers-meaning` control names policy `layers-meaning/v1` and pins the example set. Step 6 of `flow-ea-layers` returns the graph to the proxy. That direction describes the message, not the arrows inside it. `layers.requirement.json` extends the CALM 1.4 control requirement. Its example.org identifier resolves locally via `urls.json`.
3. `repair.intent.json` shows a proposed maintenance assignment. Modify `ea-layers`, preserve the proxy relationship, use the four linked clauses and verify the worked case. This is a proposed change-intent decorator, not evidence that an agent received it or repaired the code. It uses the staged schema included here, not the original wave-two timeline format.
4. Compare `results/F.json` and `results/C.json` under `responses.call-layered.data.graph`. `check.mjs` resolves drawing IDs back to CALM IDs and compares the relationship type, both endpoints, source relationship and multiplicity. It ignores order, drawing IDs and labels. These small cases assume one CALM identity per projected endpoint and edge. A summarising view would need its own policy.
5. `F.evaluation.json` records `not-met` with the expected and actual values. `reference.evaluation.json` records `met`. Each control evaluation identifies the policy and the report by digest. The report includes the provider digest and reference commit or candidate tree and patch digest. The existing [control-evaluation standard](https://github.com/finos/calm-schema/tree/100187620ff1c874d865f75b5a0422b70ddf69a4/standards/control-evaluation) uses a 1.3 decorator envelope. The schema replay also checks the 1.4 envelope. Retries, escalations and cost would belong in a separate execution record.

## What this establishes

The checks reproduce the [historical Layers mapping](https://github.com/finos/architecture-as-code/blob/47b21ce1b7119a572396269a71bca2251fcd7bf8/calm-hub-extensions/ea-layers/src/lens.ts#L182-L205) and [its tests](https://github.com/finos/architecture-as-code/blob/47b21ce1b7119a572396269a71bca2251fcd7bf8/calm-hub-extensions/ea-layers/src/lens.spec.ts#L32-L70). These are product choices. They do not define how every CALM view must work. Maintainers must agree on the mapping before making this a release gate.

The agents had already handed over their code. The brief specified Layers views and notation but omitted these detailed transformations. Neither arm received this control. Both Haiku runs lacked a provider. The original 59 observations remain unchanged. The reference calibrates the test; the 16 examples are neither a random sample nor 16 independent mistakes. They do not establish a guidance or model effect.

`collect.mjs` started each packaged service in isolation with local open access and posted 16 documents to its real lens route. It did not test Hub dispatch, authorisation or browser drawing. `prepare.mjs` and `collect.mjs` document the original lab layout, which requires the sibling `extensions-next` study and built providers. They regenerate files and are not needed for replay. `diagram.mjs` rebuilds the offline comparison from the recorded replies.

`calm validate -a hub.architecture.json --strict -u urls.json` validated the controlled architecture. Substituting an unregistered profile failed requirement validation. All 16 input architectures had zero schema errors. The two deliberate removal examples each raised two unreferenced-node warnings. The CLI validates documents; the external evaluator determines conformance of running code.

Keep the approved profile on the relationship so it remains discoverable after this intent closes. In production, pin individual examples and the adapter in a reviewed CI manifest so adding a regression case need not republish the architecture. Never execute a command supplied by an architecture. Run the standing checks even when there is no current intent. The prototype verifies the proposed handoff as well as replaying the checks.

The bundled Hub API schemas come from [architecture-as-code](https://github.com/finos/architecture-as-code/tree/47b21ce1b7119a572396269a71bca2251fcd7bf8/calm-hub/src/main/resources/META-INF/calm-extensions/schema/0). The CALM schemas and standards come from [calm-schema](https://github.com/finos/calm-schema/tree/100187620ff1c874d865f75b5a0422b70ddf69a4) and the local change-intent proposal. See `licenses/` for both projects’ notices and licences.
