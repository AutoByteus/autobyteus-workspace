<template>
  <span class="whitespace-nowrap text-xs font-normal text-gray-600">{{ t('userRequest.recommended') }}</span>
</template>

<script setup lang="ts">
import { useLocalization } from '~/composables/useLocalization'
const { t } = useLocalization()
</script>
