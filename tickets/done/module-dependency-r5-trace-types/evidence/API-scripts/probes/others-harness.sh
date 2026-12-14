set -u
for h in conversation-order native-input-history; do
  echo "=== harness:$h: pnpm test:$h"
  pnpm test:$h 2>&1 | grep -v "^stdout\|^stderr\|^$" | tail -40
  echo "harness:$h exit: ${PIPESTATUS[0]}"
  echo
done
