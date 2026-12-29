<template>
  <div class="group h-full rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 hover:border-slate-300 hover:shadow-md">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:items-start">
      <DefinitionAvatar
        class="h-16 w-16 shrink-0 rounded-xl bg-slate-100 text-2xl font-semibold tracking-wide text-slate-600"
        kind="agent"
        :name="agentDef.name"
        :avatar-url="agentDef.avatarUrl"
        :initials="avatarInitials"
      />

      <div class="min-w-0">
        <h3 class="truncate text-2xl font-semibold text-slate-900">{{ agentDef.name }}</h3>
        <p class="mt-1 text-sm text-slate-600">{{ descriptionText }}</p>
        <div v-if="agentDef.internal || ownershipBadge || ownershipLabel" class="mt-1 flex flex-wrap items-center gap-2 text-sm">
          <span
            v-if="agentDef.internal"
            class="rounded-full bg-amber-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-amber-800"
            data-testid="agent-card-internal-badge"
            :title="$t('agents.components.agents.AgentCard.internalBadgeTitle')"
          >
            {{ $t('agents.components.agents.AgentCard.internalBadge') }}
          </span>
          <span
            v-if="ownershipBadge"
            class="rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold"
            :class="isApplicationOwned ? 'bg-blue-50 text-blue-700' : 'bg-violet-50 text-violet-700'"
          >
            {{ ownershipBadge }}
          </span>
          <p v-if="ownershipLabel" class="text-slate-500">
            {{ ownershipLabel }}
          </p>
        </div>
        <DefinitionLoadIssueBadge :issues="loadIssues" />

        <div class="mt-3 space-y-2">
          <div class="flex items-start gap-2">
            <span class="min-w-[4rem] text-xs font-semibold text-slate-700">{{ $t('agents.components.agents.AgentCard.toolsSummary', { count: totalTools }) }}</span>
            <div class="flex min-w-0 flex-wrap gap-1.5">
              <span
                v-for="(tool, index) in visibleTools"
                :key="`${tool}-${index}`"
                class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
              >
                {{ tool }}
              </span>
              <span v-if="remainingToolsCount > 0" class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                +{{ remainingToolsCount }}
              </span>
              <span v-if="totalTools === 0" class="text-xs italic text-slate-500">{{ $t('agents.components.agents.AgentCard.none') }}</span>
            </div>
          </div>

          <div class="flex items-start gap-2">
            <span v-if="usesAllInstalledSkills" class="min-w-[4rem] text-xs font-semibold text-slate-700">{{ $t('agents.components.agents.AgentDetail.skillsLabel') }}</span>
            <span v-else class="min-w-[4rem] text-xs font-semibold text-slate-700">{{ $t('agents.components.agents.AgentCard.skillsSummary', { count: totalSkills }) }}</span>
            <div v-if="usesAllInstalledSkills" class="flex min-w-0 flex-wrap gap-1.5">
              <span class="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">{{ $t('agents.components.agents.AgentCard.allInstalledSkills') }}</span>
            </div>
            <div v-else class="flex min-w-0 flex-wrap gap-1.5">
              <span
                v-for="(skill, index) in visibleSkills"
                :key="`${skill}-${index}`"
                class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
              >
                {{ skill }}
              </span>
              <span v-if="remainingSkillsCount > 0" class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                +{{ remainingSkillsCount }}
              </span>
              <span v-if="totalSkills === 0" class="text-xs italic text-slate-500">{{ $t('agents.components.agents.AgentCard.none') }}</span>
            </div>
          </div>

          <div v-if="extensionNames.length" class="flex items-start gap-2" data-testid="agent-card-extensions">
            <span class="min-w-[4rem] text-xs font-semibold text-slate-700">{{ $t('extensions.agent.title') }}</span>
            <div class="flex min-w-0 flex-wrap gap-1.5">
              <span v-for="extension in extensionNames" :key="extension.id" class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {{ extension.name }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="flex w-full flex-row gap-3 sm:w-auto sm:flex-col sm:items-end">
        <button
          @click.stop="$emit('run-agent', agentDef)"
          class="inline-flex min-w-[84px] justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          {{ $t('agents.components.agents.AgentCard.run') }}
        </button>
        <button
          @click.stop="$emit('view-details', agentDef.id)"
          class="inline-flex items-center text-sm font-medium text-slate-500 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >{{ $t('agents.components.agents.AgentCard.view_details') }}<span class="ml-1" aria-hidden="true">{{ $t('agents.components.agents.AgentCard.and_rarr') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, toRefs } from 'vue';
import type { AgentDefinition } from '~/stores/agentDefinitionStore';
import type { DefinitionLoadIssueEntry } from '~/types/agentPackageDefinitions';
import DefinitionLoadIssueBadge from '~/components/definitions/DefinitionLoadIssueBadge.vue';
import {
  formatApplicationOwnershipLabel,
  normalizeDefinitionOwnershipScope,
} from '~/utils/definitionOwnership';
import DefinitionAvatar from '~/components/common/DefinitionAvatar.vue';
import { useLocalization } from '~/composables/useLocalization';
import { useApplicationStore } from '~/stores/applicationStore';
import { useExtensionsStore } from '~/stores/extensionsStore';
import { extensionNameOf } from '~/utils/extensionKit';

const props = defineProps<{
  agentDef: AgentDefinition;
}>();

defineEmits(['view-details', 'run-agent']);

const { agentDef } = toRefs(props);
const { $t } = useNuxtApp();
const { resolvedLocale } = useLocalization();
const applicationStore = useApplicationStore();
const extensionsStore = useExtensionsStore();

const MAX_TAG_PREVIEW = 3;

const toolNames = computed(() => agentDef.value.toolNames ?? []);
const skillNames = computed(() => agentDef.value.skillNames ?? []);
const usesAllInstalledSkills = computed(() => agentDef.value.skillScope === 'ALL_INSTALLED');

const totalTools = computed(() => toolNames.value.length);
const totalSkills = computed(() => skillNames.value.length);

const visibleTools = computed(() => toolNames.value.slice(0, MAX_TAG_PREVIEW));
const visibleSkills = computed(() => skillNames.value.slice(0, MAX_TAG_PREVIEW));

const remainingToolsCount = computed(() => Math.max(0, totalTools.value - MAX_TAG_PREVIEW));
const remainingSkillsCount = computed(() => Math.max(0, totalSkills.value - MAX_TAG_PREVIEW));

/** The agent's ticked extensions by name; the list's page reads the extensions. */
const extensionNames = computed(() => (agentDef.value.extensionIds ?? []).map((id) => ({
  id, name: extensionNameOf(extensionsStore.itemOf(id), id, String(resolvedLocale.value ?? 'en')),
})));

/** A listed agent is always usable, so its own issue means its last working version is in use. */
const loadIssues = computed<DefinitionLoadIssueEntry[]>(() => {
  const issue = agentDef.value.loadIssue;
  return issue
    ? [{ kind: 'AGENT', definitionId: agentDef.value.id, name: agentDef.value.name, usingLastGood: true, ...issue }]
    : [];
});

const descriptionText = computed(() => agentDef.value.description?.trim() || $t('agents.components.agents.AgentCard.noDescription'));
const ownershipScope = computed(() => normalizeDefinitionOwnershipScope(agentDef.value));
const isTeamLocal = computed(() => ownershipScope.value === 'TEAM_LOCAL');
const isApplicationOwned = computed(() => ownershipScope.value === 'APPLICATION_OWNED');
const teamLabel = computed(() =>
  isTeamLocal.value
    ? agentDef.value.ownerTeamName?.trim() || agentDef.value.ownerTeamId?.trim() || ''
    : '',
);
const applicationLabel = computed(() =>
  agentDef.value.ownerApplicationId || agentDef.value.ownerApplicationName
    ? formatApplicationOwnershipLabel(agentDef.value, applicationStore.nameOf)
    : '',
);
const ownershipBadge = computed(() => {
  if (isTeamLocal.value) {
    return 'Team-local';
  }
  if (isApplicationOwned.value) {
    return 'Application-owned';
  }
  return '';
});
const ownershipLabel = computed(() => {
  if (teamLabel.value && applicationLabel.value) {
    return `Team: ${teamLabel.value} · Application: ${applicationLabel.value}`;
  }
  if (teamLabel.value) {
    return `Team: ${teamLabel.value}`;
  }
  if (applicationLabel.value) {
    return `Application: ${applicationLabel.value}`;
  }
  return '';
});

const avatarInitials = computed(() => {
  const raw = agentDef.value.name?.trim() ?? '';
  if (!raw) {
    return 'AI';
  }
  const parts = raw.split(/\s+/).filter(Boolean).slice(0, 2);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const initials = parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
  return initials || 'AI';
});

</script>
