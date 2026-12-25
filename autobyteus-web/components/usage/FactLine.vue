<template>
  <!-- Facts in one line, "a · b · c". A fact that does not fit goes to the next line as a whole, and no dot is left at the
       end or the start of a line: each dot stands left of its fact, and the one at the start of a line is cut off. A fact that starts a
       line starts with a capital: "… left · resets Jan 1", or below it "Resets Jan 1". -->
  <span class="fact-line block">
    <span ref="line" class="-ml-3 flex flex-wrap items-baseline">
      <span v-for="(fact, index) in items" :key="index" class="relative min-w-0 pl-3" data-fact><span class="absolute left-0 w-3 text-center">·</span><span v-if="fact.name" class="mr-2 text-gray-900">{{ fact.name }}</span><span :class="fact.class">{{ starts[index] && !fact.name ? capital(fact.text) : fact.text }}</span></span>
      <span v-if="$slots.default" class="pl-3"><slot /></span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

interface Fact { text: string; class?: string; /** Before the text, without a dot between them. */ name?: string }
const props = defineProps<{ facts: readonly (string | Fact)[] }>()
const items = computed<Fact[]>(() => props.facts.map((fact) => (typeof fact === 'string' ? { text: fact } : fact)))

const line = ref<HTMLElement | null>(null)
/** Which facts start a line at the present width. The first one is written as it is given. */
const starts = ref<boolean[]>([])
const capital = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1)
const measure = () => {
  const facts = [...(line.value?.querySelectorAll<HTMLElement>(':scope > [data-fact]') ?? [])]
  const now = facts.map((fact, index) => index > 0 && fact.offsetLeft <= facts[0]!.offsetLeft)
  if (now.join() !== starts.value.join()) starts.value = now
}
// Told after layout and before painting, so the letter never changes before the reader's eyes.
let observer: ResizeObserver | null = null
onMounted(() => { measure(); observer = new ResizeObserver(measure); observer.observe(line.value!) })
onBeforeUnmount(() => observer?.disconnect())
watch(items, measure, { flush: 'post' })
</script>

<style scoped>
/* Cuts only the left side: the focus ring of a link in the line stays whole. */
.fact-line { clip-path: inset(-0.5rem -0.5rem -0.5rem 0); }
</style>
