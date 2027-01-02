<template>
  <BuilderPageFrame page="appBuilder" change-hint="change" require-words :title="t('shell.navigation.appBuilder')" :store="store" :target="target"
    :ways="store.showApps ? ['create', 'continue'] : ['create']" :ideas="appIdeasFor(store.subject)"
    :continuing="Boolean(store.subject?.runId)" :older="store.older" @drop="store.put(store.dragged)">
    <template #avatar><ApplicationIconTile v-if="store.subject" :application="store.subject" size="bar" /></template>
    <template #below>
      <button v-if="side?.width.value === 0 && store.showApps && !store.subject" type="button" class="mt-3 rounded-lg px-[0.8125rem] py-[0.3125rem] text-left text-sm font-medium leading-[1.375rem] text-blue-700 hover:text-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40" data-test="app-builder-choose-app" @click="showApps">{{ t('appBuilder.apps.choose') }}</button>
    </template>
  </BuilderPageFrame>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import BuilderPageFrame from '~/components/builder/BuilderPageFrame.vue'
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue'
import { createAppBuilderComposerTarget } from '~/composables/builder/appBuilderComposerTarget'
import { START_SURFACE_SIDE } from '~/composables/layout/useStartSurfaceTools'
import { useRightSideTabs } from '~/composables/useRightSideTabs'
import { useLocalization } from '~/composables/useLocalization'
import { useAppBuilderStore } from '~/stores/appBuilderStore'
import { useBuiltAppsStore } from '~/stores/builtAppsStore'
import { appIdeasFor } from '~/utils/appBuilder/appIdeas'

const { t } = useLocalization()
const store = useAppBuilderStore()
const built = useBuiltAppsStore()
let release: (() => void) | undefined
onMounted(() => { release = built.retain() })
onBeforeUnmount(() => release?.())

const side = inject(START_SURFACE_SIDE, null)
const { selectTabExplicitly } = useRightSideTabs()
const showApps = () => { selectTabExplicitly('apps'); side?.open() }
const router = useRouter()
const target = computed(() => store.draft
  ? createAppBuilderComposerTarget(store.draft, { navigate: route => router.push(route) })
  : null)
</script>
