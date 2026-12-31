# ARCH-REV-007: the planned imports of design-spec-part-3.md as stub files, in a throwaway clone of b108efa9a4.
# Run in the clone root, commit, then: node scripts/module-cycles/check.mjs --base HEAD~1
# Result: no new folder pair (exit 0); the cyclic file group of autobyteus-web grows from 52 to 58 files (AR-019, AR-020).
# With agentBuilderRunsStore and the page state as leaf files, that group stays as it is.
set -e
cd autobyteus-web
mkdir -p types/chat composables/builder components/builder utils/builder
printf "export {}\n" > types/chat/RunDraft.ts
sed -n '/^import/p' stores/chatDraftStore.ts > stores/runDraftEditing.ts
printf "import '~/stores/runHistoryStore'\n" > stores/agentBuilderRunsStore.ts
printf "import '~/stores/runDraftEditing'\nimport '~/stores/agentDefinitionStore'\nimport '~/stores/agentTeamDefinitionStore'\nimport '~/utils/builder/builderOrder'\nimport '~/utils/chat/chatLastModelPreference'\n" > stores/agentBuilderStore.ts
printf "import '~/stores/runHistoryStore'\nimport '~/stores/topLevelRunSources'\nimport '~/stores/agentBuilderRunsStore'\nimport '~/utils/runListProjection'\nimport '~/stores/userActionRequestsStore'\n" > stores/agentBuilderRunListStore.ts
printf "export {}\n" > utils/builder/builderOrder.ts
printf "import '~/stores/agentBuilderStore'\nimport '~/services/chat/chatLaunchService'\n" > composables/builder/agentBuilderComposerTarget.ts
printf "import '~/stores/agentRunStore'\nimport '~/stores/agentTeamRunStore'\nimport '~/stores/runHistoryStore'\n" > composables/builder/useBuilderConversationDeletion.ts
app(){ printf "import '%s'\n" "$2" >> "$1"; }
for f in topLevelRunSources agentRunStore agentTeamRunStore; do app stores/$f.ts '~/stores/agentBuilderRunsStore'; done
app stores/chatDraftStore.ts '~/stores/runDraftEditing'
app services/chat/chatLaunchService.ts '~/stores/runDraftEditing'
app composables/useRightSideTabs.ts '~/stores/agentBuilderStore'
app composables/layout/useStartSurfaceTools.ts '~/stores/agentBuilderStore'
app composables/useShellPrimaryNavigation.ts '~/stores/agentBuilderRunsStore'
app composables/userActionRequests/useWaitingMarks.ts '~/stores/agentBuilderRunListStore'
cd ../autobyteus-server-ts/src
mkdir -p agent-builder/stores agent-builder/services
printf "import '../../persistence/file/store-utils.js'\n" > agent-builder/stores/agent-builder-run-store.ts
printf "import '../stores/agent-builder-run-store.js'\n" > agent-builder/services/agent-builder-run-service.ts
printf "export {}\n" > run-history/domain/agent-builder-runs.ts
printf "import '../agent-builder/services/agent-builder-run-service.js'\nimport '../run-history/domain/agent-builder-runs.js'\n" > compositions/agent-builder-runs-composition.ts
app compositions/collaboration-composition.ts './agent-builder-runs-composition.js'
app agent-execution/services/agent-run-provisioning-service.ts '../../run-history/domain/agent-builder-runs.js'
app agent-team-execution/services/team-run-service.ts '../../run-history/domain/agent-builder-runs.js'
app run-history/services/agent-run-history-service.ts '../domain/agent-builder-runs.js'
app run-history/services/team-run-history-service.ts '../domain/agent-builder-runs.js'
