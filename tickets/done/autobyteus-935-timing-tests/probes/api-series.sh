#!/bin/bash
# API/E2E: the extensions suite again and again, one run after another, in one clone. macOS and Linux.
# usage: api-series.sh <clone> <summary file> <log folder> <label> full <count>
#        api-series.sh <clone> <summary file> <log folder> <label> jitter <jitter.mjs> <seed>...
# "full" is `npm test` as the release job runs it; "jitter" the same files with probes/jitter.mjs and the seed.
# Each run has a 600 s limit (a hang). After it, processes of the tests that are still alive are counted and listed.
# A run that fails, hangs or leaves a process keeps its whole log; the last run's log is kept too.
# The node and npm on PATH are used.
set -u
repo=$1; out=$2; logs=$3; label=$4; mode=$5; shift 5
mkdir -p "$logs"
case $mode in
  full) count=$1; runs=(); for ((i = 1; i <= count; i++)); do runs+=("$i"); done ;;
  jitter) jitter=$1; shift; runs=("$@") ;;
  *) echo "unknown mode $mode"; exit 2 ;;
esac

# A process of the tests names one of their temporary folders, or is a scripted sleep of the Computer Engine tests.
# Zombies are not listed (no command line).
pattern='(private-network-[a-z-]+-test-|private-network-own-vpn-|desktop-control-|extensions-release-)[A-Za-z0-9]{6}|/sfs-[A-Za-z0-9]{6}|/speech-[A-Za-z0-9]{6}|/ce-[A-Za-z0-9]{6}|sleep 4[123]\.[0-9]+$'
processes() { ps -axo pid=,args= | grep -E "$pattern" | grep -v -E "grep -E|api-series" | sed 's/^ *//' | sort; }
field() { grep -E "^# $1 " "$2" | tail -1 | awk '{print $3}'; }
load() { uptime | sed 's/.*averages*: //' | awk '{gsub(",",""); print $1}'; }

{
  echo "series $label: clone $(git -C "$repo" rev-parse --short HEAD), node $(node -v), $(uname -sm), started $(date '+%Y-%m-%d %H:%M:%S'), load $(load)"
} >> "$out"
for n in "${runs[@]}"; do
  log="$logs/$label-$n.log"
  before=$(processes)
  started=$(date +%s)
  set -m # the run is its own process group, so that a hung one can be ended whole
  if [ "$mode" = full ]; then
    (cd "$repo" && exec npm test) > "$log" 2>&1 < /dev/null &
  else
    (cd "$repo" && JITTER_SEED=$n NODE_OPTIONS="--import $jitter" exec node --test "tests/*.test.mjs") > "$log" 2>&1 < /dev/null &
  fi
  pid=$!
  set +m
  hung=""
  while kill -0 "$pid" 2>/dev/null; do
    if (( $(date +%s) - started > 600 )); then hung=" HANG (ended after 600 s)"; kill -KILL -- "-$pid" 2>/dev/null; break; fi
    sleep 1
  done
  wait "$pid"
  status=$?
  seconds=$(( $(date +%s) - started ))
  sleep 2
  left=$(comm -13 <(printf '%s\n' "$before") <(processes) | grep -c .)
  name="run $n"; [ "$mode" = jitter ] && name="seed $n"
  echo "$label $name: exit $status$hung | tests $(field tests "$log") pass $(field pass "$log") fail $(field fail "$log") cancelled $(field cancelled "$log") skipped $(field skipped "$log") | ${seconds} s | left behind $left | load $(load)" >> "$out"
  if [ "$status" != 0 ] || [ -n "$hung" ] || [ "$left" != 0 ]; then
    grep -E '^ *not ok ' "$log" | sed 's/^/    /' | cut -c1-220 >> "$out"
    grep -E "^ +error: |did not happen|timed out waiting" "$log" | head -6 | sed 's/^ */    /' | cut -c1-220 >> "$out"
    if [ "$left" != 0 ]; then comm -13 <(printf '%s\n' "$before") <(processes) | cut -c1-220 | sed 's/^/    left: /' >> "$out"; fi
    cp "$log" "$logs/KEEP-$label-$n.log"
  fi
  [ "$n" = "${runs[${#runs[@]}-1]}" ] || rm -f "$log"
done
echo "series $label: ended $(date '+%Y-%m-%d %H:%M:%S'), load $(load)" >> "$out"
