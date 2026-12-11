<template>
  <!-- autobyteus-83: the failed-turn card's and its picker's buttons: the product's primary (blue) and secondary (white, grey
       border) buttons. Every attribute (disabled, aria-*, data-testid, click) falls through to the button. -->
  <button type="button" class="tf-btn" :class="variant === 'primary' ? 'tf-btn-primary' : 'tf-btn-secondary'">
    <slot />
  </button>
</template>

<script setup lang="ts">
defineProps<{ variant: 'primary' | 'secondary' }>();
</script>

<style scoped>
.tf-btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.375rem; border-radius: 0.375rem; padding: 0.375rem 0.75rem; font-size: 0.875rem; line-height: 1.25rem; font-weight: 500; }
.tf-btn:focus { outline: none; }
.tf-btn:focus-visible { box-shadow: 0 0 0 2px #fff, 0 0 0 4px #3b82f6; }
.tf-btn:disabled { cursor: not-allowed; opacity: 0.6; }
.tf-btn-primary { background: #2563eb; color: #fff; }
.tf-btn-primary:hover:not(:disabled) { background: #1d4ed8; }
.tf-btn-secondary { background: #fff; color: #1f2937; border: 1px solid #d1d5db; }
.tf-btn-secondary:hover:not(:disabled) { background: #f9fafb; }
</style>
