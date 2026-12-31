<!-- Send, as in the message box: a round blue button. It is pale only while pressing
     it sends nothing; the card then says what is missing. With only optional questions it is never pale. -->
<template>
  <button
    type="submit"
    class="flex flex-shrink-0 items-center justify-center rounded-full text-white shadow-sm transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed"
    :class="[ready || card.draft.sending ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-600 opacity-50 hover:opacity-70', card.phone ? 'h-11 w-11' : 'h-9 w-9']"
    :title="card.draft.sending ? card.t('userRequest.sending') : label"
    :aria-label="card.draft.sending ? card.t('userRequest.sending') : label"
    :disabled="card.busy"
    data-testid="user-request-send"
  >
    <Icon :icon="card.draft.sending ? 'heroicons:arrow-path-solid' : icon" class="h-5 w-5" :class="{ 'animate-spin motion-reduce:animate-none': card.draft.sending }" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import type { UserActionCard } from '~/composables/userActionRequests/useUserActionCard'

withDefaults(defineProps<{ card: UserActionCard; ready: boolean; label: string; icon?: string }>(), { icon: 'heroicons:paper-airplane-solid' })
</script>
