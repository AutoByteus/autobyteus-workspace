import { defineStore } from 'pinia'
import { computed } from 'vue'
import { builderPages } from '~/utils/builder/builderPages'
import { builderPageDraft } from './builderPageDraft'
import { subjectOf } from '~/utils/builder/buildersOf'
import type { BuilderSubject } from '~/utils/builder/builderOrder'
import { createLastModelPreference } from '~/utils/chat/chatLastModelPreference'
import { DEFAULT_CHAT_AGENT_DEFINITION_ID } from '~/utils/chat/chatDefaults'

export const agentBuilderLastModel = createLastModelPreference(builderPages.agentBuilder.storage + '.lastModel')

export const useAgentBuilderStore = defineStore('agentBuilder', () => {
  const { all, ...draft } = builderPageDraft<BuilderSubject>('agentBuilder', agentBuilderLastModel)
  const subjects = computed(() => all.value
    .filter(entry => !(entry.kind === 'agent' && entry.id === DEFAULT_CHAT_AGENT_DEFINITION_ID))
    .map(subjectOf))
  return { ...draft, subjects }
})
