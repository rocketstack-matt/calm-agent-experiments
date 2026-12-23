# Test 2: does a better record lead to better code?

**In short:** we couldn't tell. Indexed prose and CALM both scored 126 out of 126 for understanding, but the code written from them didn't separate the formats.

## What we did

We gave the final records from [test 1](../01-more-markdown/README.md) to twelve more agents, three for each kind of record, and asked each one to write a small Java client. Then we built each client against CALM Hub's own helpers and ran our checks.

## What happened

| Record | Clients that passed |
| --- | --- |
| Six dated notes | 3/3 |
| One manual | 2/3 |
| Indexed prose | 2/3 |
| CALM | 3/3 |

## What it doesn't show

I wouldn't read anything into those numbers. We wrote the checks after seeing the code. The indexed prose client that failed, `r12`, had a fair argument that the record told it to do what it did. The other failure, `r21`, kept the order its supplier gave it instead of sorting by number.

## Where to look

Tests 1, 2 and 3 share [`shared/transfer`](../../shared/transfer).

| File | What it is |
| --- | --- |
| [app.mjs](../../shared/transfer/app.mjs) | The brief, and which agent got which record |
| [Bridge.java.txt](../../shared/transfer/Bridge.java.txt) | The skeleton every agent started from |
| [r12-Bridge.java.txt](../../shared/transfer/r12-Bridge.java.txt) and [r21-Bridge.java.txt](../../shared/transfer/r21-Bridge.java.txt) | The two clients that failed |
| [Probe.java.txt](../../shared/transfer/Probe.java.txt) | Our checks |
| [checks.json](../../shared/transfer/checks.json) | The results |

---

[← Test 1](../01-more-markdown/README.md) · [All experiments](../../README.md) · [Test 3 →](../03-catching-a-lost-call/README.md)
