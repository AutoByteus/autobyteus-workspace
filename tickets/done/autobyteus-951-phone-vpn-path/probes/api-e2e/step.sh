#!/bin/bash
# step.sh <run folder> <name>: the step's JavaScript on stdin, run by that harness; prints its result.
cat > "$1/steps/$2.tmp" && mv "$1/steps/$2.tmp" "$1/steps/$2.js"
for i in $(seq 1 600); do [ -f "$1/steps/$2.out" ] && break; sleep 0.5; done
cat "$1/steps/$2.out" 2>/dev/null || echo "no result after 300 s"
