<template>
  <BuilderPageFrame page="agentBuilder" change-hint="better" :store="store" :target="target"
    :ways="['create', 'improve']" :ideas="builderIdeasFor(store.subject?.kind ?? null)" @drop="store.put(store.dragged)">
    <template #avatar><BuilderAvatar v-if="store.subject" :target="store.subject" size="small" /></template>
  </BuilderPageFrame>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import BuilderPageFrame from './BuilderPageFrame.vue'
import BuilderAvatar from './BuilderAvatar.vue'
import { createAgentBuilderComposerTarget } from '~/composables/builder/agentBuilderComposerTarget'
import { useAgentBuilderStore } from '~/stores/agentBuilderStore'
import { builderIdeasFor } from '~/utils/builder/builderIdeas'

const store = useAgentBuilderStore()
const router = useRouter()
const target = computed(() => store.draft
  ? createAgentBuilderComposerTarget(store.draft, { navigate: route => router.push(route) })
  : null)
</script>
