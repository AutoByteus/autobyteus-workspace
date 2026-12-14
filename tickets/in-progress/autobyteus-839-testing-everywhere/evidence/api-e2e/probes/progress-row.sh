#!/bin/bash
# progress-row.sh <progress file> <case id> <Planned|Started|Completed> [result] [note]
# Put it at the front of the command that runs the case: progress-row.sh $P CASE Started "" "what" && <run>
printf '| %s | %s | %s | %s | %s |\n' "$(date -u '+%Y-%m-%d %H:%M:%S')" "$2" "$3" "$4" "$5" >> "$1"
