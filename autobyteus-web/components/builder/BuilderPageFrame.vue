<template>
  <div
    class="relative flex h-full min-h-0 min-w-0 flex-1 bg-white"
    :class="[membersLayout.open ? 'lg:pr-[var(--members-panel-width)]' : '', membersLayout.resizing ? '' : 'transition-[padding] duration-200 ease-out motion-reduce:transition-none']"
    :style="{ '--members-panel-width': `${Math.max(0, membersLayout.width - (side?.width.value ?? 0))}px` }"
    data-test="builder-main"
  >
    <div
      class="relative flex min-w-0 flex-1 flex-col overflow-y-auto"
      :class="$style.page"
      @dragenter.capture="over"
      @dragover.capture="over"
      @dragleave="leave"
      @drop.capture="drop"
    >
      <!-- Title and field meet at a height that follows only from the window's: what is put into the field makes it longer
           downwards, and nothing above it moves. The free height is shared out: above what one can do here, between it and
           the title, and at the end. -->
      <div class="flex shrink-0 flex-col items-center px-4 sm:px-6" :class="$style.top">
        <div class="grow-[4]" />
        <BuilderInfo :ways="info" />
        <div class="grow-[5]" />
        <BuilderTitle :title="title" class="relative pt-8 [@media(min-height:720px)_and_(max-height:800px)]:pt-6 [@media(max-height:719px)]:pt-3" :builders="store.builders" :current="store.builder" @choose="store.chooseBuilder" />
      </div>
      <div class="flex flex-1 shrink-0 flex-col items-center px-4 pb-6 pt-10 sm:px-6 [@media(min-height:720px)_and_(max-height:800px)]:pb-4 [@media(min-height:720px)_and_(max-height:800px)]:pt-8 [@media(max-height:719px)]:pb-2 [@media(max-height:719px)]:pt-3">
        <div v-if="store.presence === 'ready' && store.builder && store.draft && target" class="w-full max-w-3xl">
          <!-- No `@` here: it would hand the task to the agent he names. An agent he wants to improve is dragged or clicked
               into the field, or named in his words. -->
          <RunDraftComposer
            :key="store.draft.id"
            ref="composerRef"
            :draft="store.draft"
            :actions="store.actions"
            :target="target"
            :name="store.builder.name"
            :placeholder="t(page + '.field.' + (store.subject ? changeHint : 'empty'))"
            :mention-source="null"
            :sendable="!requireWords && Boolean(store.subject)"
            :continuing="continuing"
            :needs-words="requireWords && Boolean(store.subject)"
            :field-class="dragClass"
            @layout="membersLayout = $event"
          >
            <template v-if="store.subject" #chips>
              <span class="inline-flex max-w-full items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 py-1 pl-1.5 pr-1 text-sm font-medium text-gray-900" data-test="builder-chip">
                <slot name="avatar" />
                <span class="min-w-0 truncate">{{ store.subject.name }}</span>
                <button type="button" class="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40" :aria-label="t('agentBuilder.field.remove', { name: store.subject.name })" data-test="builder-chip-remove" @click="store.put(null)"><Icon icon="heroicons:x-mark" class="h-3.5 w-3.5" aria-hidden="true" /></button>
              </span>
            </template>
          </RunDraftComposer>
          <BuilderIdeas :key="`${store.draft.id} ${store.subject?.kind} ${store.subject?.id}`" class="mt-8 [@media(min-height:720px)_and_(max-height:800px)]:mt-6 [@media(max-height:719px)]:mt-3" :scope="page" :ideas="ideas" :current="store.ideaInField" @choose="(key) => store.writeIdea(key, t(`${page}.ideas.${key}`))" />
          <slot name="below" />
        </div>
        <BuilderPackage v-else-if="store.presence === 'missing'" :page="page" :older="older" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import RunDraftComposer from '~/components/chat/RunDraftComposer.vue'
import BuilderIdeas from '~/components/builder/BuilderIdeas.vue'
import BuilderInfo from '~/components/builder/BuilderInfo.vue'
import BuilderPackage from '~/components/workspace/agent/BuilderPackage.vue'
import BuilderTitle from '~/components/builder/BuilderTitle.vue'
import { START_SURFACE_SIDE } from '~/composables/layout/useStartSurfaceTools'
import { useLocalization } from '~/composables/useLocalization'

import type { ShallowUnwrapRef } from 'vue'
import type { BuilderChip, builderPageDraft } from '~/stores/builderPageDraft'
import type { ComposerTarget } from '~/composables/agentInput/useComposerTarget'
import type { BuilderPageId } from '~/utils/builder/builderPages'

const { t } = useLocalization()
const props = defineProps<{
  page: BuilderPageId
  store: Omit<ShallowUnwrapRef<ReturnType<typeof builderPageDraft<BuilderChip>>>, 'all' | 'put'> & { put(value: null): void }
  title?: string
  changeHint: string
  requireWords?: boolean
  target: ComposerTarget | null
  ways: readonly string[]
  ideas: readonly string[]
  continuing?: boolean
  older?: boolean
}>()
const emit = defineEmits<{ drop: [] }>()
const store = props.store
const info = computed(() => props.ways.map(way => ({
  word: t(props.page + '.way.' + way), text: t(props.page + '.way.' + way + 'Text'),
})))
const side = inject(START_SURFACE_SIDE, null)
const composerRef = ref<InstanceType<typeof RunDraftComposer> | null>(null)
const membersLayout = ref({ open: false, width: 0, resizing: false })

/** Behind the text, and after a panel that lay over the page gave the focus back. */
watch(() => store.focusRequests, () => { setTimeout(() => composerRef.value?.focusEnd(), 0) })

/** What is on its way from the list; a file that is dragged over the field stays the field's own. */
const above = ref(false)
const takes = (): boolean => Boolean(store.dragged) && store.presence === 'ready'
const over = (event: DragEvent) => { if (!takes()) return; event.preventDefault(); event.stopPropagation(); above.value = true }
const leave = (event: DragEvent) => { if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) above.value = false }
const drop = (event: DragEvent) => {
  if (!takes()) return
  event.preventDefault()
  event.stopPropagation()
  emit('drop')
  side?.closeDrawer()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
  store.dragged = null
  store.carrying = false
  above.value = false
}
watch(() => store.dragged, () => { above.value = false })
const dragClass = computed(() => {
  if (!store.dragged) return 'transition-shadow'
  return above.value ? 'transition-shadow !border-blue-500 !ring-4 !ring-blue-500/30' : 'transition-shadow !border-blue-400 !ring-2 !ring-blue-500/20'
})
</script>

<style module>
.page { container-type: inline-size; }
/* A little more than half of the free height goes above the field. The second value leaves below it what an agent in the
   field, its sentences and More need, so that a lower window does not scroll. */
.top { min-height: min(64% - 12rem, 100% - 30.375rem); }
@media (max-height: 800px) { .top { min-height: min(64% - 12rem, 100% - 28.875rem); } }
/* Here the field's lower row takes two lines. */
@container (max-width: 47.5rem) {
  .top { min-height: min(64% - 14.2rem, 100% - 32.25rem); }
  @media (max-height: 800px) { .top { min-height: min(64% - 14.2rem, 100% - 30.75rem); } }
}
</style>

<style scoped>
/* Where the field is narrow, the runtime's name gives way before the model's. */
:deep([data-test='chat-model-trigger'] > span:nth-child(2)) { flex-shrink: 100000; }
</style>
