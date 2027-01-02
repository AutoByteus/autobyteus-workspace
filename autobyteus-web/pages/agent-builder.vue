<template>
  <!-- As New chat (pages/chat.vue): the app's tools beside the page. Without a builder on this node they are New chat's,
       closed at first. -->
  <div class="flex h-full min-h-0 min-w-0 bg-white font-sans text-gray-800" data-test="agent-builder-page">
    <div class="flex h-full min-h-0 w-full flex-col">
      <WorkspaceToolShell
        :key="toolsOf"
        start-surface
        :start-tools-of="toolsOf"
        :tools-aside="store.carrying"
      >
        <BuilderMain />
      </WorkspaceToolShell>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, provide, ref, watch } from 'vue'
import BuilderMain from '~/components/builder/BuilderMain.vue'
import WorkspaceToolShell from '~/components/layout/WorkspaceToolShell.vue'
import { useBuilderSide } from '~/composables/builder/useBuilderSide'
import { START_SURFACE_WORKSPACE, startSurfaceWorkspaceOf, type StartToolsOf } from '~/composables/layout/useStartSurfaceTools'
import { useBuilderPageStore } from '~/stores/builderPageStore'
import { useAgentBuilderStore } from '~/stores/agentBuilderStore'

const store = useAgentBuilderStore()
const page = useBuilderPageStore()
page.page = 'agentBuilder'
const { showBuilder } = useBuilderSide()
void store.readDefinitions()
// Files and Terminal use the workspace chosen in the message field.
provide(START_SURFACE_WORKSPACE, computed(() => startSurfaceWorkspaceOf(store.draft?.workspace)))

// Whether there is no builder, as last known: while the lists are read again, what stands here stays.
const withoutBuilder = ref(false)
watch(() => store.presence, (presence) => {
  if (presence === 'unknown') {
    if (page.state === 'closed') page.state = 'missing'
    return
  }
  withoutBuilder.value = presence === 'missing'
  page.state = presence
  if (presence === 'ready') showBuilder()
}, { immediate: true })
const toolsOf = computed<StartToolsOf>(() => (withoutBuilder.value ? 'chat' : 'builder'))
onBeforeUnmount(() => { page.state = 'closed' })
</script>
