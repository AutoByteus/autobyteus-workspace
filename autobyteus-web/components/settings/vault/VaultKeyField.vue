<template>
  <!-- Two columns of a row: the key (Qwen: its base URL too; Vertex AI Search: its path), then Save, which takes the place of
       "In use" or Use (the slot) while something is typed. The slot keeps its width, so nothing moves. -->
  <div ref="cell" class="vault-value min-w-0 focus:outline-none" tabindex="-1" data-testid="vault-field" @keydown.esc="onEsc" @keydown.enter="onEnter">
    <div class="space-y-2">
      <VaultSecretInput
        v-model="value" :disabled="busy || testing" :placeholder="saved && !asking ? '' : t(`settings.vault.${saved ? 'enterNew' : 'enter'}${isToken ? 'Token' : 'Key'}`)"
        :label="nameOf(isToken ? 'token' : 'apiKey')" :description="saved ? t('settings.vault.savedHidden') : undefined" :dots="Boolean(saved) && !asking" testid="vault-key-input"
        @focus="asking = true" @blur="asking = false" @update:model-value="error = ''; asking = true"
      />
      <input v-if="extra" v-model="extraValue" type="text" :disabled="busy || testing" spellcheck="false" :class="field" :aria-label="nameOf(extra)" :placeholder="`${t(`settings.vault.${extra}`)}: ${extra === 'baseUrl' ? 'https://…' : 'projects/…/servingConfigs/…'}`" data-testid="vault-extra-input" @input="error = ''" />
    </div>
    <p v-if="testing" class="mt-1.5 text-sm text-gray-600" role="status" data-testid="vault-testing">{{ t('settings.vault.testing') }}</p>
    <p v-else-if="error" class="mt-1.5 text-sm text-red-600" role="alert" data-testid="vault-form-error">{{ error }}</p>
  </div>
  <div class="vault-state" @keydown.esc="onEsc">
    <div v-if="current" class="vault-mark" :class="{ invisible: changed }"><slot /></div>
    <button v-if="!current || changed" type="button" class="w-full" :class="primaryButton" :disabled="busy || testing" :aria-label="current ? `${t('settings.vault.save')}: ${current.label}` : undefined" data-testid="vault-save" @click="save">
      <span v-if="testing" class="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-b-white" aria-hidden="true"></span><template v-else>{{ t('settings.vault.save') }}</template>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useVault } from '~/stores/keyVaultStore'
import type { VaultOrganization } from '~/types/keyVault'
import VaultSecretInput from './VaultSecretInput.vue'
import { field, primaryButton } from './vaultStyles'

/**
 * A saved key shows dots (VaultSecretInput): they stand for "there is one" and say nothing about it. An organization without a
 * key has an empty field. Typing brings Save; only Save or Enter saves. A new organization (no `current`) has its Save from the start, which
 * says what is missing.
 */
const props = defineProps<{ keyring: string; current?: VaultOrganization; /** The name typed for a new one. */ label?: string; /** Its key was just removed: a new one can be typed at once. */ start?: boolean }>()
const emit = defineEmits<{ (event: 'saved'): void }>()
const { t, busy, saveKey, labelTaken, keyringName } = useVault()

/** Alibaba gives address and key together; a serving config path names the key's Google Cloud project. */
const extra = computed(() => props.keyring === 'QWEN' ? 'baseUrl' as const : props.keyring === 'VERTEX_AI_SEARCH' ? 'servingConfig' as const : null)
const saved = computed(() => props.current?.key ?? null)
const savedExtra = computed(() => (extra.value && saved.value?.[extra.value]) || '')
const isToken = computed(() => props.keyring === 'TEST_GITHUB')
const nameOf = (what: 'apiKey' | 'token' | 'baseUrl' | 'servingConfig') => props.current ? t('settings.vault.fieldOf', { field: t(`settings.vault.${what}`), label: props.current.label }) : t(`settings.vault.${what}`)

const value = ref('')
const extraValue = ref(savedExtra.value)
watch(savedExtra, (now) => { extraValue.value = now })
const error = ref('')
const testing = ref(false)
/** The field has the focus and waits for a new key. */
const asking = ref(false)
const extraChanged = computed(() => extraValue.value.trim() !== savedExtra.value)
const changed = computed(() => Boolean(value.value.trim()) || extraChanged.value)
watch(() => props.label, () => { error.value = '' })
watch(changed, (now) => { if (!now) error.value = '' })

/** Saved or undone: the field is left, so it shows the dots until it is clicked again. Tab goes on from this row. Not by the blur event: a window in the background sends none. */
const cell = ref<HTMLElement | null>(null)
onMounted(() => { if (props.start) cell.value?.querySelector('input')?.focus() })
const leave = () => { cell.value?.focus(); asking.value = false }
/** Back to what is saved. */
const onEsc = (event: KeyboardEvent) => { if (!props.current || testing.value) return; event.stopPropagation(); value.value = ''; extraValue.value = savedExtra.value; error.value = ''; leave() }
const onEnter = (event: KeyboardEvent) => { if ((event.target as HTMLElement).tagName !== 'INPUT') return; event.preventDefault(); void save() }
const problem = () => {
  const label = props.label?.trim() ?? ''
  if (!props.current) {
    if (!label) return t('settings.vault.missing.label')
  }
  if (!saved.value && !value.value.trim()) return t(`settings.vault.missing.${isToken.value ? 'token' : 'value'}`)
  if (!props.current && labelTaken(props.keyring, label)) return t('settings.vault.labelTaken', { label, provider: keyringName(props.keyring) })
  if (extra.value && !extraValue.value.trim()) return t(`settings.vault.missing.${extra.value}`)
  return extra.value === 'baseUrl' && !/^https?:\/\/\S+\.\S+/.test(extraValue.value.trim()) ? t('settings.vault.baseUrlInvalid') : ''
}
const save = async () => {
  if (busy.value || (props.current && !changed.value)) return
  error.value = problem(); if (error.value) return
  const form = {
    ...(!props.current && { label: props.label?.trim() }),
    ...(value.value.trim() && { value: value.value.trim() }),
    ...(extra.value && extraChanged.value && { [extra.value]: extraValue.value.trim() }),
  }
  testing.value = props.keyring === 'QWEN'
  const result = await saveKey(props.keyring, props.current?.id, form, extraValue.value.trim())
  testing.value = false
  if (!result.saved) { error.value = result.error; return }
  value.value = ''; emit('saved')
  if (props.current) leave()
}
defineExpose({ save })
</script>
