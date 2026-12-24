#!/usr/bin/env bash
# Runs a command in one of two lanes, so agents in several worktrees share one
# computer. Each lane runs one command at a time; the others wait their turn.
#
#   bash scripts/run-lane.sh light bun test --isolate src/order.test.ts
#   bash scripts/run-lane.sh heavy bun run validate
#
# light: one test file, one package's typecheck, Biome. It also waits while less
#        than LANE_MIN_FREE_MB (1500) of memory is free, where Linux reports it.
# heavy: an install, a build, a whole suite, validate, the browser tests.
#
# Never run one lane's command inside another's in the same lane: it waits for
# itself. A server left running doesn't belong in a lane.
set -euo pipefail

lane=${1:-}
if [[ $lane != light && $lane != heavy ]] || (($# < 2)); then
  echo "usage: bash scripts/run-lane.sh light|heavy <command...>" >&2
  exit 2
fi
shift

if ! command -v flock >/dev/null; then
  echo "run-lane.sh needs flock (on macOS: brew install flock)" >&2
  exit 127
fi

# The worktrees of a repository have this folder in common.
locks="$(git rev-parse --path-format=absolute --git-common-dir)/lanes"
mkdir -p "$locks"

if [[ $lane == light && -r /proc/meminfo ]]; then
  export LANE_MIN_FREE_MB=${LANE_MIN_FREE_MB:-1500}
  exec flock -o "$locks/light" bash -c '
    while (($(awk "/^MemAvailable/ {print int(\$2 / 1024)}" /proc/meminfo) < LANE_MIN_FREE_MB)); do
      sleep 3
    done
    exec "$@"' lane "$@"
fi
exec flock -o "$locks/$lane" "$@"
