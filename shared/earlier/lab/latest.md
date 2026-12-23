# VERSION-01: One meaning for latest

Hub client (shared/src/hub/calm-hub-client.ts): Fetches a mapped resource on behalf of command-line users.

Hub (calm-hub/src/main/java/org/finos/calm/domain/ResourceVersion.java): Owns version ordering and latest-version selection.

Hub client → Hub: The client reads the document identified by Hub's version policy.

Readers must agree with ResourceVersion.latestRelease when no version is specified. Use the last release in store order, or the last snapshot if there is no release. Commit IDs keep their store order. An empty list is a missing resource. An explicit version always wins.

Reference: calm-hub/src/test/java/org/finos/calm/domain/TestResourceVersionShould.java

Check: ordered-version-read
