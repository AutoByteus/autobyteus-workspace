<template>
  <span
    class="flex shrink-0 items-center justify-center overflow-hidden bg-slate-100 font-semibold tracking-wide text-slate-700"
    :class="sizeClasses"
    aria-hidden="true"
  >
    <img
      v-if="showIcon"
      :src="resolvedIconUrl || ''"
      alt=""
      class="h-full w-full object-cover"
      @error="iconLoadFailed = true"
    />
    <span v-else>{{ initials }}</span>
  </span>
</template>

<script setup lang="ts">
// application-full-mode-exit-732: the application's icon (or its initials), as the Applications card draws it, in the
// sizes the card, the application page and the full-mode bar use.
import { computed, ref, watch } from 'vue'
import type { ApplicationCatalogEntry } from '~/stores/applicationStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { resolveApplicationAssetUrl } from '~/utils/application/applicationAssetUrl'

const props = withDefaults(defineProps<{
  application: Pick<ApplicationCatalogEntry, 'name' | 'iconAssetPath'>
  size?: 'bar' | 'page' | 'card'
}>(), { size: 'card' })

const windowNodeContextStore = useWindowNodeContextStore()
const iconLoadFailed = ref(false)

const sizeClasses = computed(() => ({
  bar: 'h-6 w-6 rounded-md text-[0.625rem]',
  page: 'h-14 w-14 rounded-xl text-lg',
  card: 'h-14 w-14 rounded-xl text-lg',
}[props.size]))

const resolvedIconUrl = computed(() => {
  if (!props.application.iconAssetPath) return null
  try {
    return resolveApplicationAssetUrl(props.application.iconAssetPath, windowNodeContextStore.getBoundEndpoints().rest)
  } catch {
    return null
  }
})
watch(resolvedIconUrl, () => { iconLoadFailed.value = false })
const showIcon = computed(() => Boolean(resolvedIconUrl.value) && !iconLoadFailed.value)

const initials = computed(() => {
  const parts = props.application.name.trim().split(/\s+/).filter(Boolean).slice(0, 2)
  if (parts.length === 0) return 'AP'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('')
})
</script>
