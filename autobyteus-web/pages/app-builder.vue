<template>
  <!-- As New chat (pages/chat.vue): the app's tools beside the page. Without a builder on this node they are New chat's,
       closed at first. -->
  <div class="flex h-full min-h-0 min-w-0 bg-white font-sans text-gray-800" data-test="app-builder-page">
    <div class="flex h-full min-h-0 w-full flex-col">
      <WorkspaceToolShell
        :key="toolsOf"
        start-surface
        :start-tools-of="toolsOf"
        :tools-aside="store.carrying"
      >
        <AppBuilderMain />
      </WorkspaceToolShell>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, provide, watch } from 'vue'
import AppBuilderMain from '~/components/appBuilder/AppBuilderMain.vue'
import WorkspaceToolShell from '~/components/layout/WorkspaceToolShell.vue'
import { useBuilderSide } from '~/composables/builder/useBuilderSide'
import { START_SURFACE_WORKSPACE, startSurfaceWorkspaceOf, type StartToolsOf } from '~/composables/layout/useStartSurfaceTools'
import { useBuilderPageStore } from '~/stores/builderPageStore'
import { useAppBuilderStore } from '~/stores/appBuilderStore'

const store = useAppBuilderStore()
const page = useBuilderPageStore()
page.page = 'appBuilder'
const { showBuilder } = useBuilderSide('apps')
void store.readDefinitions()
// Files and Terminal use the workspace chosen in the message field.
provide(START_SURFACE_WORKSPACE, computed(() => startSurfaceWorkspaceOf(store.draft?.workspace)))

// A missing builder or an empty list leaves just the normal New chat tools.
watch(() => store.showApps, visible => {
  page.state = visible ? 'ready' : 'missing'
  if (visible) showBuilder()
}, { immediate: true })
const toolsOf = computed<StartToolsOf>(() => store.showApps ? 'apps' : 'chat')
onBeforeUnmount(() => { page.state = 'closed' })
</script>
