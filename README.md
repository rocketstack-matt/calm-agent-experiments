# CALM agent experiments

Do coding agents need [CALM](https://calm.finos.org/), an open format for describing software architecture? Tests 1 to 23 are the evidence behind a paper I'm writing for [Accidental Architect](https://www.accidental-architect.com). Tests 24 to 29 came later. I wanted to see what happened when one agent had to build on another's work for several large changes in a row.

**The short answer:** telling agents the design made the difference, as long as the model was up to the job. CALM and the Markdown we built to compare it with mostly tied. In most of the tests that Markdown had component IDs, a table of connections, numbered rules and its own checker, so it had become an architecture model of sorts. When we ran the largest job again with the design in ordinary paragraphs, they did about as well. And when agents had to keep their own records through 200 real changes, ordinary dated notes ended up as accurate as CALM.

I chose the questions and the direction. Agents built the test harness, wrote the checks, ran the trials and scored nearly all of the results. When I say "we", I mean that arrangement.

I help maintain CALM, so please check the working. If you find a mistake, raise an issue.

## Start here

Pick a question. Each experiment has its own folder, with a README that says what we did, what happened, what it doesn't show and which files are worth opening.

| Test | Question | Result |
| --- | --- | --- |
| [Before 1](experiments/00-before-test-1/README.md) | The runs that shaped the questions | Prose and CALM both beat a brief with no rules in it |
| | **Keeping a record** | |
| [1](experiments/01-more-markdown/README.md) | Does more Markdown help or distract? | More didn't hurt. Losing the older notes did |
| [2](experiments/02-better-record-better-code/README.md) | Does a better record lead to better code? | We couldn't tell |
| [3](experiments/03-catching-a-lost-call/README.md) | Can a check catch a lost call? | Yes in both formats, once someone lists the calls that must exist |
| | **Following the rules** | |
| [4](experiments/04-unusual-rule-handover/README.md) | Does an unusual rule survive a handover? | Written down 15/15, not written down 0/3 |
| [5](experiments/05-what-passing-tests-miss/README.md) | What do passing tests miss? | 12/12 passed every check, and 8 of them lost a flag |
| [6](experiments/06-finding-the-rule/README.md) | Can an agent find the rule from a change? | Mostly, if it sees the change and not only the file paths |
| [7](experiments/07-shortening-the-context/README.md) | Can a tool shorten what an agent reads? | A little, and not safely |
| | **One step at a time** | |
| [8](experiments/08-valid-design-wrong-time/README.md) | Can a valid design still be the wrong change? | Yes. The same design was rejected early and accepted later |
| [9](experiments/09-doing-only-todays-step/README.md) | Do agents do only today's step? | Nobody jumped ahead. A worked example fixed the switch |
| [10](experiments/10-stopping-an-unsafe-release/README.md) | Will a reviewer stop an unsafe release? | 126/126 stopped, given an explicit policy |
| [11](experiments/11-rename-split-remove/README.md) | What survives a rename, a split and a removal? | 9/9 read their record right, and 7/9 records were still right |
| [12](experiments/12-review-skill/README.md) | Does a review skill catch more mistakes? | 15/15 faults found with it, and 15/15 without |
| | **The large migration** | |
| [13](experiments/13-canvas-migration/README.md) | Can agents move a feature across two products? | Met the design: indexed prose 8/12, CALM 8/12, brief only 0/6 |
| [14](experiments/14-automated-checks/README.md) | Do automated checks help? | Not in this round: 7/12 without them, 4/12 with them |
| [15](experiments/15-stronger-checks/README.md) | Do stronger checks help? | A little, perhaps: 6/12 without them, 8/12 with them |
| | **Fixing what the checks catch** | |
| [16](experiments/16-blocking-a-bad-handover/README.md) | Does blocking a bad handover help? | It stopped known failures, but 9/12 were delivered either way |
| [17](experiments/17-retry-or-change-model/README.md) | After a failure, retry or change model? | A retry fixed compiler errors, not unfinished moves |
| [18](experiments/18-choosing-the-repair-model/README.md) | Can the checks choose the repair model? | 6/6 repaired, without needing the architecture to choose |
| | **Auditing the work** | |
| [19](experiments/19-audit-with-questions/README.md) | Do CALM records help an auditor? | All eight scored 11/11, with or without them |
| [20](experiments/20-recording-from-outside/README.md) | Can we record the work from outside the agent? | What changed, yes. Who did it and who approved it, no |
| [21](experiments/21-audit-without-questions/README.md) | Can an auditor find a fault by itself? | 95 of 96 found, and nobody traced one to its source |
| | **Ordinary Markdown against CALM** | |
| [22](experiments/22-plain-paragraphs/README.md) | Does the large migration need an index? | Met the design: plain paragraphs 7/12, indexed prose 4/6, CALM 4/6 |
| [23](experiments/23-two-hundred-changes/README.md) | Does a record stay right for 200 changes? | Updates missed: dated notes 64/300, indexed prose 46/300, CALM 69/300 |
| | **Building Hub extensions** | |
| [24](experiments/24-extension-framework/README.md) | Does adding CALM to a detailed specification help? | The main journey worked in 2/3 with the spec alone and 2/3 with CALM |
| [25](experiments/25-repair-and-handover/README.md) | Can another agent build on the repair? | 4/6 progressed and all four passed 59/59 checks |
| [26](experiments/26-relationship-meaning/README.md) | Did the arrows mean the right thing? | 64/64 replies were valid. Only 30/64 matched the examples |
| [27](experiments/27-matched-repairs/README.md) | Does the guide matter when the tests are the same? | Each guide: 4/4 repairs and 4/4 follow-ups passed |
| [28](experiments/28-verification-profiles/README.md) | Which checks can we reuse? | 3 profiles caught 7/7 planted Hub faults. A new code reader got 3/7 cases wrong |
| [29](experiments/29-five-handovers/README.md) | Can a design survive five large handovers? | Both histories reached 5/5. Both protected Undo and both missed a publication race |

If you only read four, I'd start with [13](experiments/13-canvas-migration/README.md) for the main comparison, [23](experiments/23-two-hundred-changes/README.md) for what happened when agents had to keep the record themselves, [5](experiments/05-what-passing-tests-miss/README.md) for how a rule gets lost while every test passes, and [15](experiments/15-stronger-checks/README.md) for the test we got wrong.

## Words I use throughout

| Term | What I mean |
| --- | --- |
| Brief only | The task and the repository, with its normal contributor guides and no design |
| Indexed prose | An architecture model written in Markdown, with component IDs, a list of connections and numbered rules |
| Plain paragraphs | The same decisions as ordinary Markdown text, with no IDs, index or numbered rules. Test 22 only |
| Dated notes | Ordinary Markdown notes, added to when something changes, with the old ones kept |
| CALM | The same components, connections and rules as CALM JSON |
| Guided | Had the design, in any format |
| Haiku, Sonnet, Sol | Claude Haiku 5.5, Claude Sonnet 5.6 and GPT-6.2 Sol. The reviewers in test 19 and the Sol runs in tests 24 to 29 used GPT-6.1 Sol |
| Hub, Canvas | CALM Hub, which stores and draws architectures, and the visual editor in CALM's VS Code extension |
| Decorator | A CALM file that attaches extra information to an architecture without changing it |

The samples are small, most conditions ran once and everything used one codebase. Nothing here ranks the models, and nothing here shows that the formats are equivalent.

## How the repository is laid out

| Folder | What's in it |
| --- | --- |
| [`experiments`](experiments) | One folder per experiment, with its README and its evidence |
| [`shared`](shared/README.md) | Evidence that belongs to more than one experiment |
| [`prototype`](prototype/README.md) | A worked example of recording what a change is meant to do |

Inside the evidence folders you'll find the original study notes. Agents wrote those while the work was going on. They're more detailed and much more technical, and some use earlier names for things. Test 23 leaves out copies of other people's pull requests. Tests 27 and 29 explain the privacy edits. [Test 29](experiments/29-five-handovers/README.md) links to the large replay archive and includes a smaller example you can check here.

## Check the scores

You need Linux and Node 26.

```sh
./verify.sh
```

It rescores tests 1, 4, 5, 6 and 13 to 29 from the saved evidence. It doesn't call a model or run any of the agents' patches. The rest need a checkout of the [FINOS monorepo](https://github.com/finos/architecture-as-code), and their notes say how. Rerunning the agents will give you different answers.

Agents wrote the patches, and none of them has been merged or reviewed for release. Treat them as untrusted code, and use a disposable machine without credentials if you want to build one. The checksums show that a file hasn't changed. They don't show who made it or when.

## Licence

Apache 2.0, the same as the [FINOS monorepo](https://github.com/finos/architecture-as-code) that the patches are based on. See [NOTICE](NOTICE).
