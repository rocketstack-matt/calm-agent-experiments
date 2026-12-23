# Before test 1: the runs that shaped the questions

**In short:** an earlier batch of smaller runs gave me the questions for the numbered experiments. I've included it because leaving out experiments is an easy way to mislead people.

## What we did

We replayed past changes to the FINOS monorepo with agents that had a brief only, the same rule as prose, or the same rule in CALM. We also grew the number of decisions, simulated months of changes and tried small local models. These runs used Claude Sonnet 5.5 rather than 5.6, and a few used GPT-6.3 Astra or small Qwen3 models.

## What happened

| What we tried | Brief only | Prose | CALM |
| --- | --- | --- | --- |
| Replaying two past tasks | 1/4 | 4/4 | 4/4 |
| Writing one method that needed an unstated rule | 7/9 | 9/9 | 9/9 |
| The same rule as a one-line edit, on a 4B Qwen3 model | 0/5 | 5/5 | 4/5 |
| Answering questions as the record grew to 8, 40 and 136 decisions | | 48/48, 48/48, 48/48 | 46/48, 47/48, 48/48 |
| Six simulated months of changes, 54 checkpoints per method | | Whole guide 42, checked 42 | Whole model 40, fetched by query 31, checked 42 |
| Replaying 881 commits to look for drift | | 169 of 193 uses covered | 169 of 193 uses covered |

When the existing code already showed the right pattern, extra guidance made no difference. Neither format noticed new callers by itself.

## What it doesn't show

Much of the Markdown in the prose column was a model too. For the first row, a script generated it from the CALM file. Most cells ran once or a few times.

## Where to look

Everything is in [`shared/earlier/lab`](../../shared/earlier/lab), and its [README](../../shared/earlier/lab/README.md) takes the runs one at a time. It's the longest one in the repository.

| File | What it is |
| --- | --- |
| [results.json](../../shared/earlier/lab/results.json) | The first replays |
| [growth-results.json](../../shared/earlier/lab/growth-results.json) | Questions as the record grew |
| [index-results.json](../../shared/earlier/lab/index-results.json) | The 881 commits |
| [hub/](../../shared/earlier/lab/hub/README.md) | Five changes to CALM Hub, one method at a time |

Tests [4](../04-unusual-rule-handover/README.md) and [5](../05-what-passing-tests-miss/README.md) grew out of this batch and share its folder.

---

[All experiments](../../README.md) · [Test 1 →](../01-more-markdown/README.md)
