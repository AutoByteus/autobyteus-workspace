<template>
  <!-- autobyteus-774 (REQ-003, REQ-004): the ⋯ of an installed application's card: Settings, then for owners Info for an
       application from AutoByteus's list (DEC-009), Reload for a folder install, Remove… (set apart) for every install
       except a built-in one.
       A folder that holds several applications says so first. -->
  <div class="relative z-10 shrink-0">
    <button
      ref="trigger"
      type="button"
      data-testid="application-card-menu-button"
      class="inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      :class="[
        open ? 'text-slate-800' : 'text-slate-500 hover:text-slate-700',
        muted ? (open ? 'bg-slate-200' : 'hover:bg-slate-200') : (open ? 'bg-slate-100' : 'hover:bg-slate-100'),
      ]"
      :aria-label="t('applicationsPage.menu.label', { name })"
      aria-haspopup="menu"
      :aria-expanded="open"
      :disabled="disabled"
      @click.stop="toggle"
    >
      <Icon icon="heroicons:ellipsis-horizontal" class="h-5 w-5" aria-hidden="true" />
    </button>

    <Teleport to="body">
      <div
        v-if="open"
        ref="menu"
        role="menu"
        :aria-label="t('applicationsPage.menu.label', { name })"
        data-testid="application-card-menu"
        class="fixed z-[70] w-60 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
        :style="menuStyle"
        @keydown.esc.stop.prevent="close(true)"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.tab="close(false)"
      >
        <button v-if="canSettings" type="button" role="menuitem" :class="[itemBase, 'text-slate-700 hover:bg-slate-50 focus:bg-slate-50']" data-testid="application-card-settings" @click="choose('settings')">
          <Icon icon="heroicons:cog-6-tooth" class="h-4 w-4 text-slate-400" aria-hidden="true" />
          {{ t('appBuilder.settings') }}
        </button>
        <div v-if="canSettings && together.length > 1" class="my-1 h-px bg-slate-100" role="separator"></div>
        <p v-if="together.length > 1" class="px-3 pb-2 pt-1.5 text-xs leading-5 text-slate-500" data-testid="application-card-menu-together">
          {{ t('applicationsPage.menu.together', { names: joinNames(together, String(resolvedLocale ?? 'en')) }) }}
        </p>
        <div v-if="together.length > 1" class="mb-1 h-px bg-slate-100" role="separator"></div>
        <button v-if="canInfo" type="button" role="menuitem" :class="[itemBase, 'text-slate-700 hover:bg-slate-50 focus:bg-slate-50']" data-testid="application-card-info" @click="choose('info')">
          <Icon icon="heroicons:information-circle" class="h-4 w-4 text-slate-400" aria-hidden="true" />
          {{ t('applicationsPage.menu.info') }}
        </button>
        <button v-if="canReload" type="button" role="menuitem" :class="[itemBase, 'text-slate-700 hover:bg-slate-50 focus:bg-slate-50']" data-testid="application-card-reload" @click="choose('reload')">
          <Icon icon="heroicons:arrow-path" class="h-4 w-4 text-slate-400" aria-hidden="true" />
          {{ t('applicationsPage.menu.reload') }}
        </button>
        <div v-if="canRemove && (canSettings || canInfo || canReload)" class="my-1 h-px bg-slate-100" role="separator"></div>
        <button v-if="canRemove" type="button" role="menuitem" :class="[itemBase, 'text-red-700 hover:bg-red-50 focus:bg-red-50']" data-testid="application-card-remove" @click="choose('remove')">
          <Icon icon="heroicons:trash" class="h-4 w-4 text-red-400" aria-hidden="true" />
          {{ t('applicationsPage.menu.remove') }}
        </button>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import { joinNames } from '~/utils/joinNames'

defineProps<{ name: string; canSettings?: boolean; canInfo: boolean; canReload: boolean; canRemove: boolean; together: string[]; disabled?: boolean; muted?: boolean }>()
const emit = defineEmits<{ settings: []; info: []; reload: []; remove: [] }>()
const { t, resolvedLocale } = useLocalization()

const open = ref(false)
const trigger = ref<HTMLButtonElement | null>(null)
const menu = ref<HTMLDivElement | null>(null)
const menuStyle = ref<Record<string, string>>({})
const itemBase = 'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm focus:outline-none'


const place = (): void => {
  const box = trigger.value?.getBoundingClientRect()
  if (!box) return
  const height = menu.value?.offsetHeight ?? 0
  const top = box.bottom + 4 + height > window.innerHeight - 8 ? Math.max(8, box.top - 4 - height) : box.bottom + 4
  menuStyle.value = { top: `${Math.round(top)}px`, left: `${Math.round(Math.max(8, box.right - 240))}px` }
}
const onOutside = (event: MouseEvent): void => {
  const target = event.target as Node
  if (!menu.value?.contains(target) && !trigger.value?.contains(target)) close(false)
}
const toggle = async (): Promise<void> => {
  if (open.value) { close(false); return }
  place()
  open.value = true
  await nextTick()
  place()
  await nextTick()
  menu.value?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({ preventScroll: true })
  document.addEventListener('mousedown', onOutside)
  window.addEventListener('scroll', onScroll, true)
}
const onScroll = (): void => close(false)
const close = (returnFocus: boolean): void => {
  open.value = false
  document.removeEventListener('mousedown', onOutside)
  window.removeEventListener('scroll', onScroll, true)
  if (returnFocus) trigger.value?.focus({ preventScroll: true })
}
const move = (step: number): void => {
  const items = Array.from(menu.value?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])
  const index = items.indexOf(document.activeElement as HTMLButtonElement)
  items[(index + step + items.length) % items.length]?.focus({ preventScroll: true })
}
const choose = (action: 'settings' | 'info' | 'reload' | 'remove'): void => {
  close(true)
  if (action === 'settings') emit('settings')
  else if (action === 'info') emit('info')
  else if (action === 'reload') emit('reload')
  else emit('remove')
}
onBeforeUnmount(() => close(false))
</script>
