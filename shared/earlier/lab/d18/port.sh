#!/usr/bin/env bash
# Recheck the hard-coded Location assertion on a private loopback device.
set -euo pipefail
root=$(realpath "$1")
lab=$(dirname "$(realpath "$0")")
id=$2
case "$id" in
  parent) tests=TestDomainResourceShould#create_a_domain_with_a_valid_name; port=18314 ;;
  *) tests=$3; port=8081 ;;
esac
tmp=$(mktemp -d "$root/port-XXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -a "$root/template/." "$tmp"
test "$(git -C "$tmp" rev-parse HEAD)" = 25c5f14b3781e5cdb12a725b27cac5e7209d700b
git -C "$tmp" update-index --refresh
if [[ $id != parent ]]; then
  git -C "$tmp" apply --index --whitespace=nowarn "$lab/$id-r2.patch"
fi
heap=1024m
name=port
if [[ $tests == 'Test*' ]]; then heap=3g; name=wide; fi
export JAVA_TOOL_OPTIONS="-XX:ActiveProcessorCount=2 -Xmx$heap -Duser.home=$HOME"
export JDK_JAVA_OPTIONS='-XX:TieredStopAtLevel=1'
rc=0
unshare -Urn bash -ec 'ip link set lo up; cd "$1"; exec ./mvnw -B -o -pl calm-hub -am -Pserver-only -Dquarkus.http.test-port="$2" -Dquarkus.http.test-ssl-port=0 -Dsurefire.failIfNoSpecifiedTests=false "-Dtest=$3" test' replay "$tmp" "$port" "$tests" >"$tmp/report.log" 2>&1 || rc=$?
{
  printf '%s · port %s · %s · heap %s\n' "$id" "$port" "$tests" "$heap"
  grep -E '^\[(INFO|ERROR)\] Tests run: .*Skipped: [0-9]+ *$|Expected header "Location"|BUILD (SUCCESS|FAILURE)' "$tmp/report.log" || tail -12 "$tmp/report.log"
} | tee "$lab/$id-$name.txt"
if [[ $id = parent ]]; then
  test "$rc" = 1
  grep -q 'Expected header "Location".*:8081/.*:18314/' "$tmp/report.log"
else
  if [[ $rc != 0 ]] || grep -q 'OutOfMemoryError' "$tmp/report.log"; then
    grep -E '(OutOfMemoryError|^\[ERROR\])' "$tmp/report.log" | head -25 || true
    exit 1
  fi
  grep -qE '^\[INFO\] Tests run: [1-9][0-9]*, Failures: 0, Errors: 0, Skipped: [0-9]+ *$' "$tmp/report.log"
  exit "$rc"
fi
