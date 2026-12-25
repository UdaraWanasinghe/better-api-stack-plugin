#!/usr/bin/env bash
# Runs a command in one of two lanes, so agents in several worktrees share one
# computer. Jobs past what it can hold wait their turn.
#
#   bash scripts/run-lane.sh light bun test --isolate src/order.test.ts
#   bash scripts/run-lane.sh heavy bun run build
#
# light: one test file, one package's typecheck, Biome. Three at a time.
# heavy: an install, a build, a suite, validate, a browser, a server, a
#        database. One at a time, a second and a third while memory allows it,
#        and one per worktree. First come, first served, but the worktrees named
#        in the file `turn`, whose merge is next, go before the others:
#          echo "phase-2.4 phase-2.5" > "$(git rev-parse --git-common-dir)/lanes/turn"
#
# Start it from inside your own worktree: that's how it tells jobs apart. Never
# run a heavy command inside another: it waits for itself.
#
# Settings: LANE_LIGHT_MB (1800) and LANE_HEAVY_MB (2500), the memory that must
# be free to start, LANE_EXTRA_MB (700), what each further heavy job needs on
# top, LANE_SLOTS (3) and LANE_MAX_CELSIUS (80). Memory and heat are read where
# Linux reports them; without that, one heavy job runs at a time.
set -uo pipefail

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
lanes="$(git rev-parse --path-format=absolute --git-common-dir)/lanes" || exit 2
tree="$(basename "$(git rev-parse --show-toplevel)")"
mkdir -p "$lanes/queue"
slots=${LANE_SLOTS:-3}

has_free_mb() {
  [[ -r /proc/meminfo ]] || return "$2"
  (($(awk '/^MemAvailable/ {print int($2 / 1024)}' /proc/meminfo) >= $1))
}

is_hot() {
  local zone
  for zone in /sys/class/thermal/thermal_zone*; do
    [[ "$(cat "$zone/type" 2>/dev/null)" == x86_pkg_temp ]] || continue
    (($(cat "$zone/temp") >= ${LANE_MAX_CELSIUS:-80} * 1000)) && return 0
  done
  return 1
}

# Runs the command and exits with its status, if the slot is free.
try_slot() {
  local slot=$1
  shift
  exec 9>"$lanes/$slot.lock"
  if flock -n 9; then
    [[ -n ${ticket:-} ]] && rm -f "$ticket"
    nice -n 10 "$@" 8>&- 9>&-
    exit $?
  fi
  exec 9>&-
}

if [[ $lane == light ]]; then
  while :; do
    if has_free_mb "${LANE_LIGHT_MB:-1800}" 0 && ! is_hot; then
      for ((slot = 1; slot <= slots; slot++)); do try_slot "light-$slot" "$@"; done
    fi
    sleep 1
  done
fi

exec 8>"$lanes/tree-$tree.lock"
flock 8
order=1
[[ " $(cat "$lanes/turn" 2>/dev/null) " == *" $tree "* ]] && order=0
ticket="$lanes/queue/$order-$(date +%s%N)-$$"
: >"$ticket"
trap 'rm -f "$ticket"' EXIT

is_first() {
  local name
  for name in $(ls "$lanes/queue" | sort); do
    if kill -0 "${name##*-}" 2>/dev/null; then
      [[ "$lanes/queue/$name" == "$ticket" ]]
      return
    fi
    rm -f "$lanes/queue/$name"
  done
  return 1
}

while :; do
  if is_first && ! is_hot; then
    for ((slot = 1; slot <= slots; slot++)); do
      needed=$((${LANE_HEAVY_MB:-2500} + (slot - 1) * ${LANE_EXTRA_MB:-700}))
      has_free_mb "$needed" "$((slot > 1))" && try_slot "heavy-$slot" "$@"
    done
  fi
  sleep 2
done
