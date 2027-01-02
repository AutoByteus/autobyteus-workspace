<template>
  <!-- A new organization is the same row: label, key, Save. The only open row of a provider without one has no Cancel. -->
  <div class="vault-line" data-testid="vault-form-add">
    <input ref="name" v-model="label" type="text" maxlength="60" class="vault-name" :class="field" :aria-label="t('settings.vault.label')" :placeholder="t('settings.vault.labelPlaceholder')" data-testid="vault-label-input" @keydown.enter.prevent="keyField?.save()" />
    <VaultKeyField ref="keyField" :keyring="keyring" :label="label" @saved="emit('saved')" />
    <div v-if="cancellable" class="flex h-9 items-center justify-end max-lg:h-11"><button type="button" :class="[linkButton, 'text-gray-700 hover:text-gray-900']" :disabled="busy" data-testid="vault-add-cancel" @click="emit('cancel')">{{ t('settings.vault.cancel') }}</button></div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useVault } from '~/stores/keyVaultStore'
import VaultKeyField from './VaultKeyField.vue'
import { field, linkButton } from './vaultStyles'

const props = defineProps<{ keyring: string; initialLabel?: string; cancellable: boolean }>()
const emit = defineEmits<{ (event: 'cancel' | 'saved'): void }>()
const { t, busy } = useVault()
const label = ref(props.initialLabel ?? '')
const name = ref<HTMLInputElement | null>(null)
const keyField = ref<InstanceType<typeof VaultKeyField> | null>(null)
onMounted(() => { if (props.cancellable) name.value?.focus() })
</script>
