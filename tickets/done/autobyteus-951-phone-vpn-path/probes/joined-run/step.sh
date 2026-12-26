#!/bin/bash
# step.sh <name>  (reads the step's JavaScript from stdin, waits for its result). JOINED_RUN is the harness's run folder.
cat > "$JOINED_RUN/steps/$1.tmp" && mv "$JOINED_RUN/steps/$1.tmp" "$JOINED_RUN/steps/$1.js"
for i in $(seq 1 600); do [ -f "$JOINED_RUN/steps/$1.out" ] && break; sleep 0.5; done
cat "$JOINED_RUN/steps/$1.out" 2>/dev/null || echo "no result after 300 s"
