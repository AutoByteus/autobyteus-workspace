<template>
  <div class="break-words text-sm leading-relaxed" :class="phone ? 'text-slate-900' : 'text-gray-900'" data-testid="asked-request">
    <component :is="several ? 'ol' : 'div'" v-if="request.action === 'answer_questions'" class="space-y-3">
      <component :is="several ? 'li' : 'div'" v-for="(question, index) in request.questions" :key="index" class="flex gap-2">
        <span v-if="several" class="tabular-nums">{{ index + 1 }}.</span>
        <div class="min-w-0">
          <p class="whitespace-pre-wrap">{{ question.text }}</p>
          <ul v-if="question.choices" class="mt-1 list-disc space-y-0.5 pl-5 text-gray-600">
            <li v-for="choice in question.choices" :key="choice">{{ choice }} <RecommendedMark v-if="choice === question.recommended" /></li>
          </ul>
          <p v-else-if="question.recommended" class="mt-1 whitespace-pre-wrap text-gray-600">{{ question.recommended }} <RecommendedMark /></p>
        </div>
      </component>
    </component>
    <template v-else-if="request.action === 'review'">
      <p v-if="request.description" class="mb-2 whitespace-pre-wrap">{{ request.description }}</p>
      <ul class="space-y-1">
        <li v-for="(address, i) in request.links" :key="'link'+i"><AddressText :address="address" /></li>
        <li v-for="(path, i) in request.reference_files" :key="'file'+i" class="font-mono text-[13px]" :title="path">{{ path.split(/[\\/]/).slice(-2).join('/') }}</li>
      </ul>
    </template>
    <template v-else>
      <p>{{ request.action_name }}</p>
      <p v-if="request.description" class="mt-2 whitespace-pre-wrap text-gray-600">{{ request.description }}</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { UserActionRequest } from '@autobyteus/agent-presentation-contracts'
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime'
import RecommendedMark from './RecommendedMark.vue'
import AddressText from './AddressText.vue'

const props = defineProps<{ request: UserActionRequest }>()
const phone = isMobileRemoteAccessRuntime()
const several = computed(() => props.request.action === 'answer_questions' && props.request.questions.length > 1)
</script>
