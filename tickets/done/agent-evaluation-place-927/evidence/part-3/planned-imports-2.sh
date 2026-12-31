# SR-086: the planned imports after AR-019 to AR-021, as stub files in a throwaway clone of b108efa9a4 (changed from the reviewer's part-3-planned-imports.sh).
# Run in the clone root, commit, then: node scripts/module-cycles/check.mjs --base HEAD~1. Result: exit 0, no new folder pair; no web file joins a circle.
set -e
cd autobyteus-web
mkdir -p types/chat composables/builder components/builder utils/builder
printf "export {}\n" > types/chat/RunDraft.ts
sed -n '/^import/p' stores/chatDraftStore.ts > stores/runDraftEditing.ts
printf "export {}\n" > stores/agentBuilderRunsStore.ts
printf "export {}\n" > stores/agentBuilderPageStore.ts
perl -pi -e "s#^import type \{ ChatDraft, ChatTarget \} from .*#import type { RunDraft } from '~/types/chat/RunDraft'#" stores/chatDraftProjectChoice.ts
perl -pi -e "s#^import \{ useChatDraftStore, type ChatDraft \} from .*#import type { RunDraft } from '~/types/chat/RunDraft'#" services/chat/chatLaunchService.ts
printf "import '~/stores/runDraftEditing'\nimport '~/stores/agentDefinitionStore'\nimport '~/stores/agentTeamDefinitionStore'\nimport '~/utils/builder/builderOrder'\nimport '~/utils/chat/chatLastModelPreference'\n" > stores/agentBuilderStore.ts
printf "import '~/stores/runHistoryStore'\nimport '~/stores/topLevelRunSources'\nimport '~/stores/agentBuilderRunsStore'\nimport '~/utils/runListProjection'\nimport '~/stores/userActionRequestsStore'\n" > stores/agentBuilderRunListStore.ts
printf "export {}\n" > utils/builder/builderOrder.ts
printf "import '~/stores/agentBuilderStore'\nimport '~/services/chat/chatLaunchService'\n" > composables/builder/agentBuilderComposerTarget.ts
printf "import '~/stores/agentRunStore'\nimport '~/stores/agentTeamRunStore'\nimport '~/stores/runHistoryStore'\n" > composables/builder/useBuilderConversationDeletion.ts
app(){ printf "import '%s'\n" "$2" >> "$1"; }
for f in topLevelRunSources agentRunStore agentTeamRunStore runHistoryLoadActions runHistoryWorkspaceHistoryActions; do app stores/$f.ts '~/stores/agentBuilderRunsStore'; done
app stores/chatDraftStore.ts '~/stores/runDraftEditing'
app services/chat/chatLaunchService.ts '~/stores/runDraftEditing'
app composables/useRightSideTabs.ts '~/stores/agentBuilderPageStore'
app composables/layout/useStartSurfaceTools.ts '~/stores/agentBuilderPageStore'
app composables/useShellPrimaryNavigation.ts '~/stores/agentBuilderRunsStore'
app composables/userActionRequests/useWaitingMarks.ts '~/stores/agentBuilderRunListStore'
printf "<template><div/></template>\n<script setup lang=\"ts\">\nimport '~/stores/agentBuilderStore'\nimport '~/stores/agentBuilderPageStore'\nimport '~/components/builder/BuilderMain.vue'\nimport '~/components/layout/WorkspaceToolShell.vue'\n</script>\n" > pages/agent-builder.vue
printf "<template><div/></template>\n<script setup lang=\"ts\">\nimport '~/stores/agentBuilderStore'\nimport '~/composables/builder/agentBuilderComposerTarget'\nimport '~/components/chat/RunDraftComposer.vue'\n</script>\n" > components/builder/BuilderMain.vue
printf "<template><div/></template>\n<script setup lang=\"ts\">\nimport '~/stores/runDraftEditing'\nimport '~/components/chat/ChatComposer.vue'\n</script>\n" > components/chat/RunDraftComposer.vue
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
