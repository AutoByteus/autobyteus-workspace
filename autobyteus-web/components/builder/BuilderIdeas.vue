<template>
  <!-- Sample questions below the message field (autobyteus-927), for somebody who does not know what to ask for: sentences as a person would say
       them, a group of their own below the field. A click writes the sentence into the field; it opens nothing and never sends. Plain text
       that begins where the field's text begins; under the pointer the line gets a soft grey ground, a little darker while it is pressed.
       No blue and no underline, which would say link; no icon in front. -->
  <ul ref="listRef" data-test="builder-ideas">
    <li v-for="key in seen" :key="key">
      <button type="button" :class="[LINE, 'text-gray-800', $style.sentence]" :aria-pressed="key === current ? 'true' : 'false'" :data-test="`builder-idea-${key}`" @click="emit('choose', key)">{{ shown(key) }}</button>
    </li>
    <li v-if="ideas.length > FIRST">
      <button type="button" :class="[LINE, 'text-sm text-gray-600']" data-test="builder-ideas-more" @click="more">{{ t('agentBuilder.ideas.more') }}<Icon icon="heroicons:arrow-path" class="ml-1.5 inline h-4 w-4 align-[-0.1875rem]" aria-hidden="true" /></button>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { builderIdeasFor, type BuilderIdeaKey } from '~/utils/builder/builderIdeas'
import { useLocalization } from '~/composables/useLocalization'

/** `kind`: what stands in the field. `current`: the idea that stands there as it was written. */
const props = defineProps<{ kind: 'agent' | 'team' | null; current: BuilderIdeaKey | null }>()
const emit = defineEmits<{ (event: 'choose', key: BuilderIdeaKey): void }>()
const { t } = useLocalization()
const LINE = 'block w-full text-balance rounded-lg px-[0.8125rem] py-[0.3125rem] text-left !leading-[1.375rem] transition-colors duration-75 hover:bg-gray-50 active:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40'
/** Four are seen. More puts the others in their place, and then the first ones again: the page never gets longer, so nothing moves. */
const FIRST = 4
const others = ref(false)
const ideas = computed(() => builderIdeasFor(props.kind))
const seen = computed(() => (others.value ? ideas.value.slice(FIRST) : ideas.value.slice(0, FIRST)))
const listRef = ref<HTMLElement | null>(null)
/** The first of the new sentences has the focus. */
const more = async () => {
  others.value = !others.value
  await nextTick()
  listRef.value?.querySelector('button')?.focus({ preventScroll: true })
}
/** A sentence with a colon at its end waits for his words. */
const shown = (key: BuilderIdeaKey) => t(`agentBuilder.ideas.${key}`).trim().replace(/:$/, ': …').replace(/：$/, '：…')
</script>

<style module>
.sentence { font-size: 1rem; }
/* Little room (the page is the container, BuilderMain.vue): each still on one line. */
@container (max-width: 36rem) { .sentence { font-size: 0.9375rem; } }
</style>
