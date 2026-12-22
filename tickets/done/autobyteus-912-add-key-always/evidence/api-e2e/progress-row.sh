#!/bin/sh
# usage: progress-row.sh <CASE> <Started|Checkpoint|Completed> [result] [note]
printf '| %s | %s | %s | %s | %s |\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" "$2" "${3:-}" "${4:-}" >> "$(dirname "$0")/../../api-e2e-test-progress.md"
