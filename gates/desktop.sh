#!/bin/bash
set -eu
exec unshare -Urn -- sh -c 'ip link set lo up; exec xvfb-run -a -s "-screen 0 1920x1200x24" node "$@"' sh "$(dirname "$0")/desktop.mjs" "$@"
