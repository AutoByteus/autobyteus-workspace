<template>
  <button type="button" :class="secondaryButton" :aria-label="label" data-testid="vault-copy" @click="copy"><span role="status">{{ done ? t('settings.vault.copied') : t('settings.vault.copy') }}</span></button>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { secondaryButton } from './vaultStyles'

const props = defineProps<{ value: string; label: string }>()
const { t } = useLocalization()
const done = ref(false)
const copy = async () => {
  try { await navigator.clipboard.writeText(props.value) } catch { const area = Object.assign(document.createElement('textarea'), { value: props.value }); document.body.append(area); area.select(); document.execCommand('copy'); area.remove() }
  done.value = true; setTimeout(() => { done.value = false }, 2000)
}
</script>
