<template>
  <!-- The list of API keys and Others: groups of names, each with a small dot. Beside the details it is a menu; stacked it is the page
       itself: full width, no scrolling of its own, and each name opens its own page. -->
  <nav :class="stacked ? 'w-full' : '-ml-3 w-64 flex-shrink-0 border-r border-gray-100 pr-4'" :aria-label="label">
    <template v-for="(group, index) in groups" :key="group.id">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-gray-500" :class="[stacked ? 'pb-1' : 'px-3 pb-1.5 pt-2', index ? (stacked ? 'mt-7' : 'mt-3') : '']">{{ group.name }}</h3>
      <button
        v-for="item in group.items" :key="item.id" type="button" class="flex w-full items-center text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
        :class="stacked ? 'min-h-12 border-b border-gray-100 py-2 text-gray-900 active:bg-gray-50' : ['scroll-my-6 rounded-lg px-3 py-2.5', selected === item.id ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900']"
        :aria-current="!stacked && selected === item.id ? 'true' : undefined" :data-testid="`${testid}-${item.id}`" @click="emit('select', item.id)"
      >
        <Icon v-if="item.dot === 'new'" icon="heroicons:plus-20-solid" class="-ml-1 mr-2 h-4 w-4 flex-shrink-0" aria-hidden="true" />
        <span v-else class="mr-3 h-2 w-2 flex-shrink-0 rounded-full" :class="DOTS[item.dot]" aria-hidden="true"></span>
        <span class="font-medium" :class="stacked ? 'min-w-0 flex-1 break-words text-base' : 'truncate text-sm'" :title="stacked ? undefined : item.name">{{ item.name }}</span>
        <span v-if="item.dotText" class="sr-only">{{ item.dotText }}</span>
        <Icon v-if="stacked" icon="heroicons:chevron-right-20-solid" class="ml-2 h-5 w-5 flex-shrink-0 text-gray-400" aria-hidden="true" />
      </button>
    </template>
  </nav>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import type { MenuGroup } from './vaultMenu'

defineProps<{ groups: MenuGroup[]; selected: string; label: string; testid: string; stacked: boolean }>()
const emit = defineEmits<{ (event: 'select', id: string): void }>()
/** noKeyNeeded: the name stays aligned, without a dot. */
const DOTS: Record<string, string> = { ready: 'bg-green-500', attention: 'bg-amber-500', none: 'bg-gray-300', unknown: 'bg-gray-300' }
</script>
