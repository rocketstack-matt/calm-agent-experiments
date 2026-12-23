# Hub discovery

The entry `rest` lives in `src/rest.mjs`. It calls `lists` and `search` and `window` directly.

The entry `mcp` lives in `src/mcp.mjs`. It calls `lists` and `search` and `window` directly.

The entry `counts` lives in `src/counts.mjs`. It calls `store` and `visibility` directly.

The entry `read` lives in `src/read.mjs`. It calls `store` and `history` directly.

The part `lists` lives in `src/lists.mjs`. It calls `store` and `live` directly.

The part `search` lives in `src/search.mjs`. It calls `projection` directly.

The part `store` lives in `src/store.mjs`. It calls `mongo` and `nitrite` and `github` directly.

The part `mongo` lives in `src/mongo.mjs`. It has no outgoing calls.

The part `nitrite` lives in `src/nitrite.mjs`. It has no outgoing calls.

The part `github` lives in `src/github.mjs`. It has no outgoing calls.

The entry `export` lives in `src/export.mjs`. It calls `lists` directly.

The part `projection` lives in `src/projection.mjs`. It calls `mongo` and `nitrite` directly.

The entry `digest` lives in `src/digest.mjs`. It calls `projection` directly.

The entry `alerts` lives in `src/alerts.mjs`. It calls `projection` and `read` directly.

The part `window` lives in `src/window.mjs`. It has no outgoing calls.

The entry `mirror` lives in `src/mirror.mjs`. It calls `lists` and `window` directly.

The part `visibility` lives in `src/visibility.mjs`. It is a compatibility adapter for `counts` only and calls `live` directly.

The part `live` lives in `src/live.mjs`. It provides visibility for current lists and counts and calls `store` directly.

The part `history` lives in `src/history.mjs`. It provides revision status and calls `store` directly.
