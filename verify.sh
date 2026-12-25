#!/usr/bin/env bash
# Rescore the saved evidence offline. Needs Node 26. Calls no model and runs none of the agents' patches.
set -uo pipefail
cd "$(dirname "$0")"
failed=0
check() { # check <label> <folder> <command>
	if (cd "$2" && bash -c "set -eo pipefail; $3") >/dev/null 2>&1; then echo "ok      $1"; else echo "FAILED  $1"; failed=1; fi
}
sums='sha256sum -c SHA256SUMS --quiet'
check 'Test 1' shared/transfer 'node audit.mjs'
check 'Test 4' shared/earlier/lab/field 'node report.mjs | cmp - report.json'
check 'Test 5' shared/earlier/lab/d18 'node report.mjs | cmp - report.json'
check 'Test 6' shared/changed-files/lab/blind 'node study.mjs && node score.mjs'
check 'Test 13' experiments/13-canvas-migration/canvas "$sums && node score.mjs --verify"
check 'Test 14' experiments/14-automated-checks/gates "$sums && node score.mjs --verify"
check 'Test 15' experiments/15-stronger-checks/links "$sums && node score.mjs --verify"
check 'Test 16' experiments/16-blocking-a-bad-handover/repair "$sums && node score.mjs --verify"
check 'Test 17' experiments/17-retry-or-change-model/escalation "$sums && node score.mjs --verify"
check 'Test 18' experiments/18-choosing-the-repair-model/routing "$sums && node score.mjs --verify"
check 'Test 19' experiments/19-audit-with-questions/audit-trial 'node admin/verify.mjs && node admin/score.mjs --reveal | cmp - scores.json'
check 'Test 20' experiments/20-recording-from-outside/live 'node verify.mjs'
check 'Test 21' experiments/21-audit-without-questions/discovery "$sums && node prepare.mjs && node check.mjs && node report.mjs"
check 'Test 22' experiments/22-plain-paragraphs/note "$sums && node prepare.mjs && node score.mjs --verify && node compare.mjs"
# Test 23's checksums also list the pull request copies that aren't published here.
check 'Test 23' experiments/23-two-hundred-changes/hub-drift "grep -v ' ./chronicle/packets/' SHA256SUMS | sha256sum -c --quiet && node chronicle/reconcile.mjs && node chronicle/score.mjs | cmp - chronicle/report.json"
check 'Test 24' experiments/24-extension-framework/wave-one-comparison "$sums && node ../score.mjs"
check 'Test 25' experiments/25-repair-and-handover/extensions-repair-and-lenses "$sums && node ../score.mjs"
check 'Test 26' experiments/26-relationship-meaning/lens-policy 'sha256sum -c policy.sha256 --quiet && node replay.mjs'
check 'Test 27' experiments/27-matched-repairs/layers-matched-repairs 'sha256sum -c manifest.sha256 --quiet && node ../score.mjs'
check 'Test 28' experiments/28-verification-profiles/calm-verify-prototype 'node replay.cjs'
check 'Test 29' experiments/29-five-handovers/hub-assurance-through-snapshots "$sums && node ../score.mjs"
exit $failed
