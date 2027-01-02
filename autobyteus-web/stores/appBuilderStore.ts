import { defineStore } from 'pinia'
import { computed, watch } from 'vue'
import { builderPages } from '~/utils/builder/builderPages'
import { builderPageDraft } from './builderPageDraft'
import { useBuiltAppsStore, type BuiltApp } from './builtAppsStore'
import { createLastModelPreference } from '~/utils/chat/chatLastModelPreference'

export const appBuilderLastModel = createLastModelPreference(builderPages.appBuilder.storage + '.lastModel')

export const useAppBuilderStore = defineStore('appBuilder', () => {
  const { all, ...draft } = builderPageDraft<BuiltApp>('appBuilder', appBuilderLastModel)
  const built = useBuiltAppsStore()
  const older = computed(() => draft.presence.value === 'missing' &&
    all.value.some(entry => entry.kind === 'team' && entry.id === 'agent-package-creator-team'))
  const showApps = computed(() => draft.presence.value === 'ready' && built.apps.length > 0)
  watch(() => built.apps, apps => {
    if (!draft.subject.value) return
    const app = apps.find(app => app.id === draft.subject.value?.id)
    if (app) draft.subject.value = app
    else draft.put(null)
  })
  return { ...draft, older, showApps }
})
