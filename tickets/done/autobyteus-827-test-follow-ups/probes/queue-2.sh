#!/bin/bash
# Items 2 to 5 on the base, one at a time.
W="$(cd "$(dirname "$0")/../../../.." && pwd -P)"; T="$W/tickets/in-progress/autobyteus-827-test-follow-ups"; C="$T/probes/check.sh"
V="pnpm exec vitest run --no-watch --maxWorkers=2"
$C INV-20-item-5-migrations autobyteus-server-ts $V tests/unit/app-data-migrations tests/app-data-migrations tests/release/record-released-migration-order.test.ts tests/integration/app-data-migrations tests/architecture/others/app-data-migration-boundaries.test.ts
$C INV-21-item-2-native-input . pnpm test:native-input-history
$C INV-22-build-mobile-demo autobyteus-web pnpm build:mobile-web --demo
$C INV-23-item-3-mobile-demo autobyteus-web pnpm test:e2e:mobile-demo
$C INV-24-item-4-message-box autobyteus-web pnpm test:e2e:application-chat-message-box --output-dir=$T/evidence/INV-24-message-box
echo queue-2 done
