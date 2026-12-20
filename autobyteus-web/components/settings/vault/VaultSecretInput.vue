<template>
  <div class="relative min-w-0">
    <input
      :value="modelValue" :type="shown ? 'text' : 'password'" :disabled="disabled" autocomplete="new-password" spellcheck="false"
      :class="[field, modelValue ? 'pr-10 max-lg:pr-12' : '']" :placeholder="placeholder" :aria-label="label" :aria-describedby="description ? describedBy : undefined" :data-testid="testid"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)" @focus="emit('focus')" @blur="emit('blur')"
    />
    <!-- A saved key: always 16 dots, drawn by the browser as it draws typed ones, so both look the same. Not in the input's value. -->
    <span v-if="dots && !modelValue" class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-[13px] text-sm max-lg:text-base text-gray-900 [-webkit-text-security:disc]" aria-hidden="true" data-testid="vault-dots">{{ 'x'.repeat(16) }}</span>
    <span v-if="description" :id="describedBy" class="sr-only">{{ description }}</span>
    <!-- It shows what was typed, so it is there once something is. -->
    <button v-if="modelValue" type="button" class="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 max-lg:right-0 max-lg:p-3.5 text-gray-400 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :aria-label="shown ? t('settings.vault.hideTyped') : t('settings.vault.showTyped')" data-testid="vault-eye" @click="shown = !shown">
      <Icon v-if="shown" icon="heroicons:eye-slash-20-solid" class="h-4 w-4" /><Icon v-else icon="heroicons:eye-20-solid" class="h-4 w-4" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import { field } from './vaultStyles'

const props = defineProps<{ modelValue: string; placeholder?: string; label?: string; /** For screen readers, in place of the placeholder. */ description?: string; /** A key is saved: shows dots for it. */ dots?: boolean; testid?: string; disabled?: boolean }>()
const emit = defineEmits<{ (event: 'update:modelValue', value: string): void; (event: 'focus' | 'blur'): void }>()
const { t } = useLocalization()
const describedBy = useId()
const shown = ref(false)
watch(() => props.modelValue, (value) => { if (!value) shown.value = false })
</script>
