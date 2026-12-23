# Canvas audit experiment

Eight fresh GPT-6.1 Sol reviewers each substantiated 11 of 11 decisions with all 58 required citations. Both reviewers in each group reached that ceiling. Only one of the six reviewers offered a guide reported using one, the matched JSON export. Neither CALM reviewer said they consulted an execution decorator.

The questions specified the joins and required original evidence. Reviewers could write inline analysis. They worked independently by instruction in one shared orb. We did not enforce filesystem separation or measure file access. All answer objects were identical, and seven complete response files were identical. These were separate assignments with a constrained output format. They do not provide eight different interpretations or independent replication on other projects. The study tests making guides available, not making reviewers use them. It did not measure human audit time, cost or discovery of unprompted issues.

## Repeat the scoring

With Node 26, from this folder in a trusted download, run:

```sh
node admin/verify.mjs
node --test admin/score.test.mjs
node admin/score.mjs
node admin/score.mjs --reveal
node receipt-check.mjs
```

The first command verifies the frozen packets, questions, scorer and key, recomputing the key from the primary evidence in each packet. The manifest SHA-256 before dispatch was `ead98067b35e5e5413a132d0f2d389a9bb37b0941aa938148c694a65a26d2a8b`. It excludes the subsequent response files. The two score commands reproduce `masked.json` and `scores.json`, including the digest of each response. `audit-plan.md` and `admin/protocol.md` describe the two blocks and the scoring rules. No reviewers were replaced. No training or model calls are required to rescore. Do not run supplied code from an untrusted copy.

Each packet contains 565 shared files. Only Q11 uses altered exhibits. For that question we removed one receipt and substituted another in the packets after generating the guides. The original archive was not changed. The source data are Git diffs, local CI-style checks, audits, assignment and save logs, not hosted CI records or full conversations.

`receipt-check.mjs` is an additional diagnostic written **after** scoring. It compares gate IDs and patch hashes for all expected checks, also checking the file digest where the guide supplies it. The raw adapter knows the experiment’s directory conventions and which maintenance jobs required another gate. The three indexes supply those links. All four identify the same two defects. A match means the receipt identifies the submitted patch. It does not mean the patch passed, and a missing patch together with a missing receipt is outside this test. No signatures or trust service were tested.
