#!/bin/bash
# autobyteus-916 API/E2E: crashes, unhandled rejections and tokens in node logs. Counts only; no secret is printed.
# Usage: log-scan.sh <log file>...   Runs on the Mac and in the VM.
for file in "$@"; do
  name="$(basename "$file")"
  unhandled="$(grep -ciE 'unhandled|uncaught' "$file")"
  tokens="$(grep -cE 'mcpg_[A-Za-z0-9_-]{20,}' "$file")"
  fatal="$(grep -cE '"level":60' "$file")"
  lines="$(wc -l < "$file" | tr -d ' ')"
  echo "$name: lines=$lines unhandled-or-uncaught=$unhandled fatal=$fatal gateway-tokens=$tokens"
done
