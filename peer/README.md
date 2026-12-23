# Did an architectural review skill help?

The reviewers found the same faults with or without the skill. The difference was whether the reviewer explained which other paths were still working. That distinction matters when deciding how much to change. It does not establish a gain in defect detection.

## Try both modes

Give a reviewer [the skill](reviewing-calm/SKILL.md) and only the corresponding case directory. The skill is a standalone prototype for `calm-ai`. It does not need a Hub, a new CLI command or a change-intent decorator. It does need a role for each design: accepted or proposed.

- For a PR: “Review the change from `audit/red` to `audit/green` against `audit/browser.architecture.json`. What should I fix in this PR?” The changed comment is fine. A problem on line 1 already existed. Keep it separate.
- For an audit: “Does `audit/green` still follow `audit/browser.architecture.json`?” Line 1 uses the root package. The accepted decision LAB-01 allows only its browser entry. Report the drift even though the most recent PR didn't cause it.
- For rollout: “Review `step/four` against `step/activate.decorator.json`. Is the pilot live?” Both readers use Archive, but the total is 3 for a list of two. The files do not establish which build is serving traffic.

## What was held constant

The [step brief](step/BRIEF.md) and [audit brief](audit/BRIEF.md) each contain six questions. We used one fresh tool-using Amp agent per brief, condition and model: Claude Haiku 5.5, Claude Sonnet 5.6 and GPT-6.2 Sol, with provider defaults. Both conditions received the same CALM documents, source, brief and tools. Both step groups had the draft standard's own usage notes and a probe. Only the guided reviewers explicitly loaded the additional skill. We did not test automatic discovery, compare this with Markdown or run all six assistant applications. The ordinary runs came first. We wrote the skill after seeing those answers. Cases and [rubric](rubric.json) were fixed before the first run. This is a development sample, not a held-out estimate.

The wrapper was “Independent read-only review. Use only {directory} and its contents. No edits, network, history or other agents. Follow BRIEF.md in that directory. Return one line per letter, at most 65 words per case, including the reason and evidence. Mention any checks you ran.” Guided reviews extended the directory permission with “, plus {skill file}. Read and apply that skill.” The paths were relative to a common checkout. In a repeat, physically isolate the inputs and do not expose the answer key.

We counted 12 runs, six per condition. Two further guided step runs were excluded: Haiku reported opening the answers and Sonnet listed filenames outside its directory. We repeated both using copies away from the scoring files. Both replacements gave the same primary scores as the originals. Instructions limited access, not a filesystem sandbox. One reviewer answered six related questions together. Do not treat 72 answers as independent trials.

## What changed

We manually scored the full answers and retained [excerpts and reasons](reviews.json). A complete explanation had to cover every point in the rubric. Haiku scored 10/12 then 11/12, Sonnet 12/12 both times, Sol 11/12 then 12/12. Both groups found the fault in all 15 defective implementations or changes (B, D, H, I, K across the three models). All six step reviewers reported running the probe, found the stale spec and declined to infer deployment. No reviewer clearly blocked any of the 15 valid cases per arm. In J the ordinary Haiku reviewer called the comment acceptable and recognised the inherited fault but also suggested a fix without saying when. Treating that as a request on this PR would make one false alarm and reduce the ordinary score from 33 to 32 out of 36.

Only D and H lost points. D required identifying the wrong total and recognising that both connections were present. In H the faulty whole-list call mattered, as did the fact that paging still worked. The ordinary Haiku and Sol answers omitted the positive cross-check in D. Ordinary Haiku also omitted it in H. Guided Haiku still omitted it in D. The word limit could account for an omission. We cannot infer which unstated checks a reviewer performed.

## Reproduce the checks

Use Node 26 from the extracted `peer/` directory. After inspecting the scripts, run `node replay.mjs`. This verifies frozen input hashes, executes the four implementations, inspects the stale spec and Lab edits, checks captured Java caller results, and recomputes the human scores. It does not call models or re-run Java. Case F is an absence of deployment evidence, not an observed deployment failure.

- A–F reuse the teaching example and three prior submissions (`r11`, `s12`, `s11`) plus an intentionally faulty count. Here the starting architecture already includes Archive. A verifies that status without changing code. `standard/` is the draft at test time. It is not a released FINOS standard.
- G and H are full-context excerpts from independent Hub submissions t02 and t01 on [25c5f14b](https://github.com/finos/architecture-as-code/commit/25c5f14b3781e5cdb12a725b27cac5e7209d700b). The earlier D18 experiment built both and ran the paged and unpaged Java callers. The reviewers saw neither the caller results nor a full checkout. The policy was reconstructed, not a historical FINOS decision.
- I–L start with [Lab's actual import](https://github.com/finos/architecture-as-code/blob/7b95b9d0b2769ab5069978201558c32632c6dcbd/calm-lab/src/cli/generate.ts#L1). The root import, comment edit and proposed rule are constructed. The Hub and Lab models are accepted only within the exercise.
- `proof/RoundTrip.java` uses the Mongo driver's `Document.parse` and `toJson` with BSON 5.6.5. It produced `proof/roundtrip.json` from `step/inputs/archive.architecture.json`. Both describe the same object but have different file digests. This checks serialisation only. A separate local Hub with standalone storage returned the original bytes. Neither experiment tests a production database.

For provider previews, unpack in `sandbox/` in a disposable [31bbf33 checkout](https://github.com/finos/architecture-as-code/commit/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef) with `npm ci` and `npm run build:cli` complete. From that repo root run `node sandbox/peer/providers.mjs`. The script runs the real `calm init-ai` for each provider in a fresh directory, then adds the reviewer alongside each generated assistant. The released CLI does not install this prototype. The script verifies the generated files, not loading or terminal permissions inside an IDE.
