#!/bin/bash
# IMP-01 red on base (autobyteus-738): the changed production files at origin/personal (127bc64358), the ticket's specs
# and its two new additive modules kept; run the ticket's specs; restore and compare. Run from the worktree root.
set -euo pipefail
BASE=127bc64358
FILES="autobyteus-web/demo/streams/agentStream.ts autobyteus-web/demo/streams/index.ts autobyteus-web/demo/world/content/messages.ts
autobyteus-web/demo/world/participantMessages.ts autobyteus-web/demo/graphql/collaboration.ts autobyteus-web/demo/graphql/operations.ts
autobyteus-web/components/agentInput/AgentUserInputTextArea.vue autobyteus-web/components/agentInput/ComposerMentionMirror.vue
autobyteus-web/components/mobile/MobileRemoteAccessShell.vue autobyteus-web/components/mobile/MobilePairingBootstrap.vue
autobyteus-web/components/mobile/runScreen/MobileRunTargetView.vue autobyteus-web/services/agentStreaming/agentRunStreamReconnection.ts"
BACKUP=$(mktemp -d)
tar -cf "$BACKUP/changed.tar" $FILES
for f in $FILES; do git show "$BASE:./$f" > "$f"; done
set +e
(cd autobyteus-web && NUXT_TEST=true pnpm exec vitest run --maxWorkers=2 \
  demo/__tests__/demoStreams.spec.ts demo/__tests__/demoParticipantMessages.spec.ts \
  services/agentStreaming/__tests__/agentRunStreamReconnection.spec.ts components/mobile/runScreen/__tests__/MobileRunScreen.spec.ts \
  components/agentInput/__tests__/composerFontSize.spec.ts composables/mobile/__tests__/useMobileKeyboardScrollRestore.spec.ts)
STATUS=$?
set -e
tar -xf "$BACKUP/changed.tar"
mkdir "$BACKUP/check" && tar -xf "$BACKUP/changed.tar" -C "$BACKUP/check"
for f in $FILES; do cmp "$f" "$BACKUP/check/$f"; done
echo "restored and identical; vitest exit $STATUS"
rm "$BACKUP/changed.tar" && rm -r "$BACKUP/check" && rmdir "$BACKUP"
