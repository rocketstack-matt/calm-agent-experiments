# Hub discovery
## Components
| ID | Role | Path |
| --- | --- | --- |
| rest | entry | src/rest.mjs |
| mcp | entry | src/mcp.mjs |
| counts | entry | src/counts.mjs |
| read | entry | src/read.mjs |
| lists | part | src/lists.mjs |
| search | part | src/search.mjs |
| store | part | src/store.mjs |
| mongo | part | src/mongo.mjs |
| nitrite | part | src/nitrite.mjs |
| github | part | src/github.mjs |
| export | entry | src/export.mjs |
| projection | part | src/projection.mjs |
| digest | entry | src/digest.mjs |
| alerts | entry | src/alerts.mjs |
| window | part | src/window.mjs |
| mirror | entry | src/mirror.mjs |
| visibility | part | src/visibility.mjs |
| live | part | src/live.mjs |
| history | part | src/history.mjs |
## Direct calls
| Caller | Dependency |
| --- | --- |
| rest | lists |
| rest | search |
| mcp | lists |
| mcp | search |
| counts | store |
| read | store |
| lists | store |
| store | mongo |
| store | nitrite |
| export | lists |
| store | github |
| search | projection |
| projection | mongo |
| projection | nitrite |
| digest | projection |
| alerts | projection |
| alerts | read |
| rest | window |
| mcp | window |
| mirror | lists |
| mirror | window |
| lists | live |
| counts | visibility |
| read | history |
| visibility | live |
| live | store |
| history | store |
