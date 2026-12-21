<template>
  <!-- One secret of an owner in Others, or the one key of a custom provider: its name, its value, then Save while something is typed. The same field as a key in API keys (VaultKeyField). -->
  <div class="vault-secret" :class="{ 'vault-secret-typed': value.trim() }" data-testid="vault-secret" @keydown.esc="onEsc">
    <div class="vault-secret-name min-w-0">
      <p class="break-words text-sm text-gray-700"><template v-for="(part, index) in name.split(/(?<=_)/)" :key="index">{{ part }}<wbr></template></p>
      <p v-if="secret.required && !isSet" class="mt-0.5 text-xs text-amber-700" data-testid="vault-secret-required">{{ t('settings.vault.other.required') }}</p>
    </div>
    <div ref="cell" class="min-w-0 focus:outline-none" tabindex="-1" @keydown.enter="onEnter">
      <VaultSecretInput
        v-model="value" :disabled="busy || testing" :placeholder="!isSet ? t('settings.vault.other.notSet') : asking ? t('settings.vault.other.enterNew') : ''"
        :label="t('settings.vault.other.secretOf', { secret: name, owner: owner.name })" :description="isSet ? t('settings.vault.savedHidden') : undefined" :dots="isSet && !asking" testid="vault-secret-input"
        @focus="asking = true" @blur="asking = false" @update:model-value="error = ''; asking = true"
      />
      <p v-if="testing" class="mt-1.5 text-sm text-gray-600" role="status" data-testid="vault-testing">{{ t('settings.vault.testing') }}</p>
      <p v-else-if="error" class="mt-1.5 text-sm text-red-600" role="alert" data-testid="vault-form-error">{{ error }}</p>
    </div>
    <div class="vault-secret-save">
      <button v-if="value.trim()" type="button" class="w-full" :class="primaryButton" :disabled="busy || testing" :aria-label="`${t('settings.vault.save')}: ${name}, ${owner.name}`" data-testid="vault-save" @click="save">
        <span v-if="testing" class="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-b-white" aria-hidden="true"></span><template v-else>{{ t('settings.vault.save') }}</template>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useVault } from '~/stores/keyVaultStore'
import type { OtherSecret, SecretOwner } from '~/types/keyVault'
import VaultSecretInput from './VaultSecretInput.vue'
import { primaryButton } from './vaultStyles'

const props = defineProps<{ owner: SecretOwner; secret: OtherSecret }>()
const { t, busy, saveSecret, notify } = useVault()

/** The owner's own name for it; an owner's one unnamed secret is called after what it is. */
const name = computed(() => props.secret.label ?? t(`settings.vault.${props.owner.kind === 'custom' ? 'apiKey' : 'token'}`))
const isSet = computed(() => props.secret.state === 'set')
const value = ref('')
const error = ref('')
const testing = ref(false)
const asking = ref(false)

/** Saved or undone: back to the dots (or "Not set"), also when the window is in the background and the field gets no blur event. */
const cell = ref<HTMLElement | null>(null)
const leave = () => { cell.value?.focus(); asking.value = false }
const onEsc = (event: KeyboardEvent) => { if (testing.value || !value.value) return; event.stopPropagation(); value.value = ''; error.value = ''; leave() }
const onEnter = (event: KeyboardEvent) => { if ((event.target as HTMLElement).tagName !== 'INPUT') return; event.preventDefault(); void save() }
const save = async () => {
  if (busy.value || !value.value.trim()) return
  error.value = ''; testing.value = props.owner.kind === 'integration' || props.owner.kind === 'custom'
  const answer = await saveSecret(props.owner, props.secret, value.value); testing.value = false
  if (answer.refused) error.value = answer.refused
  if (!answer.saved) return
  value.value = ''; notify(t('settings.vault.other.saved', { owner: props.owner.name, secret: name.value })); leave()
}
</script>

<!-- The parent has the class vault-secrets. By its width, like the rows of API keys. Wide: name, value, and the value ends at the page's right edge; Save takes a place
     there while something is typed. Narrow: one under the other. -->
<style>
.vault-secrets { container-type: inline-size; }
.vault-secret { display: grid; gap: 0.375rem; align-items: start; }
.vault-secret-save { justify-self: start; min-width: 5.5rem; }
.vault-secret-save:empty { display: none; }
@container (min-width: 34rem) {
  .vault-secret { grid-template-columns: 12rem minmax(0, 1fr); column-gap: 0.75rem; }
  .vault-secret-typed { grid-template-columns: 12rem minmax(0, 1fr) 5.5rem; }
  .vault-secret-name { padding-top: 0.5rem; }
  @media (max-width: 1023.98px) { .vault-secret-name { padding-top: 0.75rem; } }
}
</style>
