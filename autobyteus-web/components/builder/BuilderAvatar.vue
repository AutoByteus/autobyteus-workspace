<template>
  <DefinitionAvatar
    :kind="target.kind"
    :name="target.name"
    :avatar-url="avatarUrl"
    alt=""
    :icon-class="size === 'small' ? 'h-3.5 w-3.5' : 'h-5 w-5'"
    class="bg-slate-100 font-semibold text-slate-600"
    :class="[size === 'small' ? 'h-6 w-6 text-[0.5625rem]' : size === 'header' ? 'h-8 w-8 text-[0.625rem]' : 'h-10 w-10 text-sm', target.kind === 'team' ? (size === 'small' ? 'rounded-md' : 'rounded-lg') : 'rounded-full']"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import DefinitionAvatar from '~/components/common/DefinitionAvatar.vue'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore'
import type { BuilderSubject } from '~/utils/builder/builderOrder'

const props = withDefaults(defineProps<{ target: BuilderSubject; size?: 'small' | 'header' | 'card' }>(), { size: 'card' })
const agents = useAgentDefinitionStore()
const teams = useAgentTeamDefinitionStore()
const avatarUrl = computed(() => (props.target.kind === 'team'
  ? teams.agentTeamDefinitions.find((entry) => entry.id === props.target.id)?.avatarUrl
  : agents.getAgentDefinitionById(props.target.id)?.avatarUrl) ?? null)
</script>
