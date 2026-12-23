Work only in the disposable checkout at `/home/user/workspace/repo/sandbox/canvas-live/worker`. Its staged changes are the starting point. Keep them staged and leave your edits uncommitted.

Fix a Hub lens label bug: long words can wrap in the middle of an emoji. Widths, wrapping, single-line shortening and the ellipsis on the last visible line should all use Unicode code points. Preserve ASCII output. Grapheme clusters are out of scope.

Change only TypeScript source and tests under `calm-diagram/src/lens/` in that checkout. Start with `geometry.ts`. Add regression coverage and run `npm_config_offline=true GOMAXPROCS=2 RAYON_NUM_THREADS=2 npm test -w calm-diagram -- src/lens --maxWorkers=1` from the disposable checkout root with Node 26. Report the changed files, test result and any remaining issue.

Use the installed dependencies read-only. Do not install packages, use the network, start agents, change the Git index, commit or push. Do not change the parent repository or other checkouts.
