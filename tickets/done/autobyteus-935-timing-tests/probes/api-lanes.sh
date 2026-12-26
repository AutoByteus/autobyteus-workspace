#!/bin/bash
# API/E2E: the repeated runs of one system, in order, with their evidence files and progress rows.
# usage: api-lanes.sh <linux|macos> <scratch folder W> <Lima folder L>
# Linux: in the throwaway VM `lx` of <L> (clones ~/ext-head, ~/ext-base; Node in ~/node; api-series.sh in /tmp).
# macOS: the fresh clone <W>/ext-head with the Node of <W>/dl, and a HOME of its own.
set -u
lane=$1; W=$2; L=$3
T=$(cd "$(dirname "$0")/.." && pwd)
E=$T/evidence
P=$T/api-e2e-test-progress.md
seeds_linux="1 2 3 4 5 6 7 8 9 10 101 102 103 104 105 106 107 108 109 110"
seeds_macos="1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 101 102 103 104 105 106 107 108 109 110 111 112 113 114 115 116 117 118 119 120"
row() { printf '| %s | %s | %s | %s | %s |\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" "$2" "$3" "$4" >> "$P"; }
header() { # <file> <case> <command> <environment>
  { echo "# check: $2"; echo "# command: $3"; echo "# commit: ext 7665027a22 (base ae4dba9)"; echo "# environment: $4"; echo "# date: $(date '+%Y-%m-%d %H:%M'), recorded by api_e2e_engineer"; echo; } > "$1"
}
judge() { # <file>: Pass when every run line says exit 0, no hang, nothing left behind
  local runs bad
  runs=$(grep -cE ' (run|seed) [0-9]+: exit ' "$1")
  bad=$(grep -E ' (run|seed) [0-9]+: exit ' "$1" | grep -cvE ': exit 0 \|.*left behind 0 ')
  if [ "$runs" -gt 0 ] && [ "$bad" = 0 ]; then echo "Pass $runs runs, 0 bad"; else echo "Fail $runs runs, $bad bad"; fi
}

if [ "$lane" = linux ]; then
  vm() { "$L/lc.sh" shell --workdir /tmp lx bash -c "export PATH=\$HOME/node/bin:\$HOME/go/bin:/usr/bin:/bin GOPATH=\$HOME/gopath; mkdir -p \$HOME/out/logs; $1"; }
  env_text="Lima VM (vz) on this Mac: Ubuntu 24.04.5 arm64, kernel 6.8.0-155, 4 CPU, 8 GiB, no mounts; Node v22.24.0 from nodejs.org (SHASUMS256 checked); fresh clone"
  series() { # <case> <file name> <command text> <clone> <label> <mode args...>
    local id=$1 name=$2 text=$3 clone=$4 label=$5; shift 5
    row "$id" Started "" "Linux VM: $text"
    vm "bash /tmp/api-series.sh \$HOME/$clone \$HOME/out/$name \$HOME/out/logs $label $*"
    header "$E/$name" "$id" "$text" "$env_text"
    vm "cat \$HOME/out/$name" >> "$E/$name"
  }
  series API-01 API-01-linux-full-runs.txt "probes/api-series.sh <clone> … head full 30 (npm test, 30 in a row)" ext-head head full 30
  row API-01 Completed "$(judge "$E/API-01-linux-full-runs.txt")" "API-01-linux-full-runs.txt"
  series API-03 API-03-linux-small-delays.txt "probes/api-series.sh <clone> … jitter probes/jitter.mjs, seeds $seeds_linux" ext-head head-jitter jitter /tmp/jitter.mjs $seeds_linux
  row API-03 Completed "$(judge "$E/API-03-linux-small-delays.txt")" "API-03-linux-small-delays.txt"
  # The control on the old base: a measurement; failures here are expected.
  row API-04 Started "" "Linux VM: base ae4dba9, 15 full runs and the same 20 seeds"
  vm "bash /tmp/api-series.sh \$HOME/ext-base \$HOME/out/API-04-linux-base-control.txt \$HOME/out/logs base full 15; bash /tmp/api-series.sh \$HOME/ext-base \$HOME/out/API-04-linux-base-control.txt \$HOME/out/logs base-jitter jitter /tmp/jitter.mjs $seeds_linux"
  header "$E/API-04-linux-base-control.txt" API-04 "probes/api-series.sh on a clone at ae4dba9: base full 15, then base jitter seeds $seeds_linux" "$env_text (base ae4dba9)"
  vm "cat \$HOME/out/API-04-linux-base-control.txt" >> "$E/API-04-linux-base-control.txt"
  row API-04 Completed "Recorded" "API-04-linux-base-control.txt"
  echo "linux lane done $(date '+%H:%M')"
else
  export PATH="$W/dl/node-v22.24.0-darwin-arm64/bin:/usr/bin:/bin:/usr/sbin:/sbin" HOME="$W/home"
  env_text="macOS $(sw_vers -productVersion) (Darwin $(uname -r), arm64), Node v22.24.0 from nodejs.org (SHASUMS256 checked), fresh clone, own HOME, the system TMPDIR"
  row API-07 Started "" "macOS: npm test, 10 in a row"
  header "$E/API-07-macos-full-runs.txt" API-07 "probes/api-series.sh <clone> … head full 10 (npm test, 10 in a row)" "$env_text"
  bash "$T/probes/api-series.sh" "$W/ext-head" "$E/API-07-macos-full-runs.txt" "$W/logs" head full 10
  row API-07 Completed "$(judge "$E/API-07-macos-full-runs.txt")" "API-07-macos-full-runs.txt"
  row API-08 Started "" "macOS: small delays, 40 seeds"
  header "$E/API-08-macos-small-delays.txt" API-08 "probes/api-series.sh <clone> … jitter probes/jitter.mjs, seeds $seeds_macos" "$env_text"
  bash "$T/probes/api-series.sh" "$W/ext-head" "$E/API-08-macos-small-delays.txt" "$W/logs" head-jitter jitter "$T/probes/jitter.mjs" $seeds_macos
  row API-08 Completed "$(judge "$E/API-08-macos-small-delays.txt")" "API-08-macos-small-delays.txt"
  echo "macos lane done $(date '+%H:%M')"
fi
