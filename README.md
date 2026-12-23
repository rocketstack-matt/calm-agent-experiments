# CALM agent experiments

The evidence behind a paper I'm writing for [Accidental Architect](https://www.accidental-architect.com) about whether coding agents need [CALM](https://calm.finos.org/), an open format for describing software architecture. It holds the protocols, the inputs the agents were given, the patches they wrote, the scores and the scripts that produced them.

I chose the questions and the direction. Agents built the test harness, wrote the checks, ran the trials and scored nearly all of the results.

I help maintain CALM, so please check the working. If you find a mistake, raise an issue.

## What is where

| Folder | Tests | What it covers |
| --- | --- | --- |
| `transfer` | 1 to 3 | Six releases of a design, handed between models |
| `earlier/lab/field` | 4 | Eighteen two-agent handovers on CALM Hub |
| `earlier/lab/d18` | 5 | Twelve patches that passed 105 checks |
| `changed-files` | 5 and 6 | The reviews for test 5, and finding a rule from a change |
| `context` | 7 | The `calm context --diff` prototype |
| `transition` | 8 | A valid design at the wrong time |
| `rollout` | 9 to 11 | Doing one step, stopping a release, and long handovers |
| `peer` | 12 | The review skill |
| `canvas`, `gates`, `links` | 13 to 15 | The large migration, three rounds |
| `repair` | 16 | Advice against a mandatory check |
| `escalation` | 17 | Retry, or change model |
| `routing` | 18 | Choosing the repair model from the checks |
| `audit-trial` | 19 | Eight independent audits |
| `live`, `length` | 20 | A recorded assignment, and a later check on its patch |
| `discovery` | 21 | Twelve audits without the questions |
| `intent-lab` | None | The change-intent prototype |
| `earlier/lab` | Before test 1 | The runs that shaped the questions |

Most folders have their own README, with the method, the limits and how to replay it.

## Rescore it offline

You need Node 26. These commands read the saved evidence. They don't call a model or rebuild the applications.

```sh
for t in canvas gates links repair escalation routing; do
  (cd "$t" && sha256sum -c SHA256SUMS --quiet && node score.mjs --verify > /dev/null && echo "$t ok")
done
node audit-trial/admin/verify.mjs
node audit-trial/admin/score.mjs --reveal
node live/verify.mjs
(cd discovery && sha256sum -c SHA256SUMS --quiet && node prepare.mjs && node check.mjs && node report.mjs) > /dev/null && echo "discovery ok"
```

Rerunning the agents will give you different answers.

## Before you run anything else

Agents wrote the patches, and none of them has been merged or reviewed for release. Treat them as untrusted code, and use a disposable machine without credentials if you want to build one.

The hashes show that a file hasn't changed. They don't show who made it or when.

## Licence

Apache 2.0, the same as the [FINOS monorepo](https://github.com/finos/architecture-as-code) that the patches are based on. See `NOTICE`.
