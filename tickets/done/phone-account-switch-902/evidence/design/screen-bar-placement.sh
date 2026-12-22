# The review's planned-imports.sh with the revised design's placement: MobileScreenBar.vue in components/mobile/common/.
set -e
W902=/Users/normy/autobyteus_org/autobyteus-worktrees/phone-account-switch-902; D=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-910-agent-kept-computers
cd "$(mktemp -d)"; git clone -q --shared --no-checkout "$W902" g; cd g; git checkout -q -b probe e19bc82c07
ln -s $D/autobyteus-web/node_modules autobyteus-web/node_modules 2>/dev/null || true
cd autobyteus-web
cat > composables/mobile/useMobileAccounts.ts <<'X'
import { AgentRuntimes } from '~/graphql/queries/agentRuntimesQueries';
import { UseAgentRuntimeAccount, CheckAgentRuntimes } from '~/graphql/mutations/agentRuntimesMutations';
import { forgetNodeRuntimeReading } from '~/services/runContinuation/nodeRuntimeReading';
import { getApolloClient } from '~/utils/apolloClient';
import type { AgentRuntime } from '~/types/agentRuntimes';
export const useMobileAccounts = (_: AgentRuntime) => [AgentRuntimes, UseAgentRuntimeAccount, CheckAgentRuntimes, forgetNodeRuntimeReading, getApolloClient];
X
mkdir -p components/mobile/accounts
printf '%s\n' '<template><i /></template>' '<script setup lang="ts">' "import { isUpdating } from '~/components/settings/agent-runtimes/agentRuntimesPresentation';" "import type { AgentRuntime } from '~/types/agentRuntimes';" 'const a: AgentRuntime | null = null; void isUpdating; void a;' '</script>' > components/mobile/accounts/MobileRuntimeAccounts.vue
cp components/mobile/accounts/MobileRuntimeAccounts.vue components/mobile/accounts/MobileSwitchConfirm.vue
printf '%s\n' '<template><i /></template>' '<script setup lang="ts">' "import MobileScreenBar from '~/components/mobile/MobileScreenBar.vue';" "import MobileRuntimeAccounts from './MobileRuntimeAccounts.vue';" "import MobileSwitchConfirm from './MobileSwitchConfirm.vue';" "import { isUpdating } from '~/components/settings/agent-runtimes/agentRuntimesPresentation';" "import type { useMobileAccounts } from '~/composables/mobile/useMobileAccounts';" 'void isUpdating;' '</script>' > components/mobile/accounts/MobileAccounts.vue
python3 -I - <<'P'
import re
def add(p, lines):
    s=open(p).read(); i=s.index('<script setup lang="ts">')+len('<script setup lang="ts">')
    open(p,'w').write(s[:i]+'\n'+lines+s[i:])
add('components/mobile/MobilePairedShell.vue',"import { useMobileAccounts } from '~/composables/mobile/useMobileAccounts';\nimport MobileAccounts from '~/components/mobile/accounts/MobileAccounts.vue';")
add('components/conversation/segments/TurnFailureSegment.vue',"import { useMobileNavigation } from '~/composables/mobile/useMobileNavigation';\nimport { forgetNodeRuntimeReading } from '~/services/runContinuation/nodeRuntimeReading';")
P
mkdir -p components/mobile/common; git mv components/mobile/MobileScreenBar.vue components/mobile/common/MobileScreenBar.vue
grep -rl 'components/mobile/MobileScreenBar.vue' components | xargs sed -i '' 's#components/mobile/MobileScreenBar.vue#components/mobile/common/MobileScreenBar.vue#'
cd ..; git add -A autobyteus-web/composables autobyteus-web/components; git -c user.name=x -c user.email=x@x commit -qm probe
node scripts/module-cycles/check.mjs --base e19bc82c07; echo exit $?
