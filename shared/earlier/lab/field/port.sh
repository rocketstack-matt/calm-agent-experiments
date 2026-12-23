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
export JAVA_TOOL_OPTIONS="-XX:ActiveProcessorCount=2 -Xmx1024m -Duser.home=$HOME"
export JDK_JAVA_OPTIONS='-XX:TieredStopAtLevel=1'
rc=0
unshare -Urn bash -ec 'ip link set lo up; cd "$1"; exec ./mvnw -B -o -pl calm-hub -am -Pserver-only -Dquarkus.http.test-port="$2" -Dquarkus.http.test-ssl-port=0 -Dsurefire.failIfNoSpecifiedTests=false "-Dtest=$3" test' replay "$tmp" "$port" "$tests" >"$tmp/report.log" 2>&1 || rc=$?
{
  printf '%s · port %s · %s\n' "$id" "$port" "$tests"
  grep -E '^\[(INFO|ERROR)\] Tests run: .*Skipped: [0-9]+ *$|Expected header "Location"|BUILD (SUCCESS|FAILURE)' "$tmp/report.log" || tail -12 "$tmp/report.log"
} | tee "$lab/$id-port.txt"
if [[ $id = parent ]]; then
  test "$rc" = 1
  grep -q 'Expected header "Location".*:8081/.*:18314/' "$tmp/report.log"
else
  exit "$rc"
fi
