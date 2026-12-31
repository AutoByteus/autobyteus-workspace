<!-- the card of an open request. It is a box of the same kind as the message box
     under it. One frame, thin lines inside, rows to pick from, the round Send in its corner; an own answer is written straight
     into the box. The amber head names what is asked. -->
<template>
  <section
    class="my-2 w-full max-w-xl overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow has-[textarea:focus]:border-blue-300 has-[textarea:focus]:ring-2 has-[textarea:focus]:ring-blue-500/20"
    :aria-labelledby="card.titleId"
    data-testid="user-request-card"
  >
    <form :inert="card.settling" novalidate @submit.prevent="card.submit()">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-3" :class="card.description ? '' : 'bg-[#fff8e8] px-4 py-3'">
        <div class="flex min-w-0 gap-2.5" :class="card.description ? 'w-full bg-[#fff8e8] px-4 py-3' : 'flex-1 basis-48'">
          <Icon icon="heroicons:hand-raised-20-solid" class="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-500" aria-hidden="true" />
          <h3 :id="card.titleId" class="min-w-0 break-words text-base font-semibold leading-6 text-gray-900"><span :id="card.single ? card.questionId(0) : undefined" data-testid="user-request-name">{{ card.name }}</span>{{ ' ' }}
            <span v-if="card.single && hint(0)" class="inline-block text-sm font-normal text-gray-500">{{ hint(0) }}</span></h3>
        </div>
        <p v-if="card.description" class="w-full whitespace-pre-wrap break-words px-4 text-sm text-gray-900"
          :class="{ 'pb-3': card.review }">{{ card.description }}</p>
        <div v-if="card.request.action === 'other'" class="flex gap-2" :class="{ 'ml-auto pb-2.5 pr-2.5': card.description }" data-send-row>
          <button v-if="card.computerId" type="button" :class="[BUTTON, PRIMARY]" :title="card.t('userRequest.showTitle')" :disabled="card.busy" data-testid="user-request-show" @click="card.show()">
            <Icon icon="heroicons:computer-desktop" class="h-4 w-4" aria-hidden="true" />{{ card.t('userRequest.show') }}
          </button>
          <button type="submit" :class="[BUTTON, card.computerId ? SECONDARY : PRIMARY]" :disabled="card.busy" data-testid="user-request-send">{{ card.t(card.sending ? 'userRequest.sending' : 'userRequest.done') }}</button>
        </div>
      </div>

      <!-- Questions -->
      <div
        v-for="(question, index) in card.questions"
        :key="index"
        v-bind="card.groupAttrs(index)"
        class="scroll-my-4 border-t border-gray-100"
        :class="question.choices || card.single ? '' : 'transition-colors focus-within:bg-blue-50/40'"
      >
        <div v-if="!card.single" class="flex items-baseline justify-between gap-3 px-4 pt-3">
          <p class="min-w-0 break-words text-sm font-medium leading-5 text-gray-900"><label :id="card.questionId(index)" :for="question.choices ? undefined : card.fieldId(index)">{{ question.text }}</label></p>
          <span v-if="card.isMissing(index)" :id="card.missingId(index)" class="flex-shrink-0 text-xs font-medium text-red-600" data-testid="user-request-missing">{{ card.t('userRequest.missing') }}</span>
          <span v-else-if="hint(index)" class="flex-shrink-0 text-xs text-gray-500">{{ hint(index) }}</span>
        </div>
        <div v-if="question.choices" :class="card.single ? 'divide-y divide-gray-100' : 'pb-1.5 pt-1'">
          <button
            v-for="choice in question.choices"
            :key="choice"
            v-bind="card.choiceAttrs(index, choice)"
            class="group flex w-full items-start gap-3 px-4 text-left text-sm leading-5 text-gray-900 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            :class="[card.isPicked(index, choice) ? 'bg-blue-50' : 'enabled:hover:bg-gray-25', card.phone ? 'py-3' : card.single ? 'py-2.5' : 'py-2']"
          >
            <span
              class="mt-px flex h-[1.125rem] w-[1.125rem] flex-shrink-0 items-center justify-center border transition-colors"
              :class="[question.multiple ? 'rounded-[0.3125rem]' : 'rounded-full', card.isPicked(index, choice) ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300 bg-white group-hover:border-blue-500']"
              aria-hidden="true"
            >
              <template v-if="card.isPicked(index, choice)">
                <Icon v-if="question.multiple" icon="heroicons:check-16-solid" class="h-3.5 w-3.5" />
                <span v-else class="h-1.5 w-1.5 rounded-full bg-white" />
              </template>
            </span>
            <span class="min-w-0 break-words">{{ choice }} <RecommendedMark v-if="choice === question.recommended" /></span>
          </button>
        </div>
        <div v-else class="flex items-end gap-2 pl-4 pr-2.5" :class="card.single ? 'py-2.5' : 'pb-3 pt-1'">
          <div v-if="question.recommended" class="group/field relative grid min-w-0 flex-1 grid-cols-1 items-end pr-11"
            :class="card.phone ? 'min-h-11 py-2.5' : 'min-h-9 py-1.5'">
            <textarea v-auto-grow v-bind="card.fieldAttrs(index)" :aria-labelledby="card.questionId(index)"
              :class="[FIELD, 'col-start-1 row-start-1 w-full self-start']" />
            <span v-if="card.suggested(index)" class="pointer-events-none col-start-1 row-start-1 whitespace-pre-wrap break-words leading-6"
              :class="card.phone ? 'text-base' : 'text-sm'"><span class="invisible" aria-hidden="true">{{ question.recommended + ' ' }}</span><RecommendedMark :id="card.markId(index)" /></span>
            <button v-if="card.valueOf(index)" type="button" tabindex="-1" :disabled="!!card.draft.sending" :title="card.t('userRequest.clear')" :aria-label="card.t('userRequest.clear')"
              class="absolute right-0 hidden items-center justify-center text-gray-500 group-focus-within/field:flex"
              :class="card.phone ? 'bottom-0 h-11 w-11' : 'bottom-1.5 h-6 w-6'"
              @pointerdown.prevent @mousedown.prevent @click="card.clear(index)">
              <Icon icon="heroicons:x-mark-20-solid" class="h-4 w-4" aria-hidden="true" />
            </button>
            <button v-else type="button" class="absolute bottom-0 right-0 text-xs font-medium text-blue-600"
              :class="card.phone ? 'h-11' : 'h-9'" :disabled="!!card.draft.sending" @click="card.restore(index, $event)">{{ card.t('userRequest.useRecommended') }}</button>
          </div>
          <textarea v-else v-auto-grow v-bind="card.fieldAttrs(index)" :placeholder="card.t('userRequest.yourAnswer')" :aria-labelledby="card.questionId(index)" :class="[FIELD, card.single ? (card.phone ? 'my-2.5' : 'my-1.5') : '']" />
          <RequestSendButton v-if="card.single" data-send-row :card="card" :ready="card.ready" :label="card.t('userRequest.send')" />
        </div>
      </div>

      <!-- Links and files -->
      <ul v-if="card.review" class="divide-y divide-gray-100 border-t border-gray-100">
        <li v-for="(address, index) in card.links" :key="'link'+index"><AddressText row :address="address" /></li>
        <li v-for="(path, index) in card.files" :key="index">
          <button v-bind="card.fileAttrs(path)" class="group flex w-full items-center gap-2.5 px-4 text-left text-sm text-gray-900 transition-colors hover:bg-gray-25 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500" :class="card.phone ? 'py-3' : 'py-2.5'">
            <Icon icon="heroicons:document-text" class="h-5 w-5 flex-shrink-0 text-blue-600" aria-hidden="true" />
            <span class="min-w-0 flex-1 truncate group-hover:text-blue-700">{{ card.fileName(path) }}</span>
            <Icon icon="heroicons:chevron-right-20-solid" class="h-4 w-4 flex-shrink-0 text-gray-400 group-hover:text-blue-600" aria-hidden="true" />
          </button>
        </li>
      </ul>
      <div v-if="card.review && card.draft.changing" class="scroll-my-4 border-t border-gray-100" data-testid="user-request-question">
        <div class="px-4 pb-1 pt-3">
          <textarea v-auto-grow v-bind="card.fieldAttrs(0)" :placeholder="card.t('userRequest.change')" :aria-label="card.t('userRequest.change')" :class="[FIELD, 'w-full']" />
        </div>
      </div>

      <UserRequestNotice v-if="card.draft.failed && !foot" class="px-4 pb-2.5" :class="{ 'pt-2.5': card.request?.action === 'other' }" :failed="card.draft.failed" />

      <!-- What is missing on the left, Send in the corner: no line above it, as in the message box -->
      <div v-if="foot" class="flex items-center gap-2 px-2.5 pb-2.5" :class="lastIsList ? 'pt-2' : ''" data-send-row>
        <UserRequestNotice v-if="card.draft.failed" class="min-w-0 flex-1 pl-1.5" :failed="card.draft.failed" />
        <span v-else-if="firstMissing" :id="card.missingId(0)" class="pl-1.5 text-xs font-medium text-red-600" data-testid="user-request-missing">{{ card.t('userRequest.missing') }}</span>
        <template v-if="card.review">
          <button type="button" :class="[BUTTON, QUIET, 'ml-auto']" :disabled="card.busy" data-testid="user-request-change" @click="card.toggleChange()">{{ card.t(card.draft.changing ? 'userRequest.back' : 'userRequest.askForChanges') }}</button>
          <button v-if="!card.draft.changing" type="submit" :class="[BUTTON, PRIMARY]" :disabled="card.busy" data-testid="user-request-send">{{ card.t(card.sending ? 'userRequest.sending' : 'userRequest.looksGood') }}</button>
        </template>
        <RequestSendButton v-if="!card.review || card.draft.changing" :class="{ 'ml-auto': !card.review }" :card="card" :ready="card.ready" :label="card.t('userRequest.send')" />
      </div>
      <p v-else-if="firstMissing" :id="card.missingId(0)" class="px-4 pb-2.5 text-xs font-medium text-red-600" data-testid="user-request-missing">{{ card.t('userRequest.missing') }}</p>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AddressText from '~/components/userAction/AddressText.vue'
import RecommendedMark from '~/components/userAction/RecommendedMark.vue'
import { Icon } from '@iconify/vue'
import UserRequestNotice from './UserRequestNotice.vue'
import RequestSendButton from './RequestSendButton.vue'
import type { UserActionCard } from '~/composables/userActionRequests/useUserActionCard'

const props = defineProps<{ card: UserActionCard }>()
const vAutoGrow = props.card.vAutoGrow
const FIELD = `block min-w-0 flex-1 resize-none overflow-hidden border-0 bg-transparent p-0 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0 disabled:text-gray-500 ${props.card.phone ? 'text-base leading-6' : 'text-sm leading-6'}`
const BUTTON = `inline-flex flex-shrink-0 items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 ${props.card.phone ? 'h-11 px-5' : 'h-9 px-4'}`
const PRIMARY = 'bg-blue-600 text-white shadow-sm enabled:hover:bg-blue-700'
const SECONDARY = 'border border-gray-200 bg-white text-gray-800 enabled:hover:bg-gray-25'
const QUIET = 'text-gray-700 enabled:hover:bg-gray-100'
/** One question in his own words has Send beside the words; an action has its buttons in the head. */
const foot = computed(() => props.card.review || (props.card.questions.length > 0 && !(props.card.single && !props.card.questions[0]!.choices)))
/** Rows and choices keep a small space to Send; under a field the field's own is enough. */
const lastIsList = computed(() => (props.card.review ? !props.card.draft.changing : Boolean(props.card.questions.at(-1)?.choices)))
const firstMissing = computed(() => (props.card.single || props.card.review) && props.card.isMissing(0))
const hint = (index: number): string => {
  const question = props.card.questions[index]!
  return [question.multiple && props.card.t('userRequest.multiple'), question.optional && props.card.t('userRequest.optional')].filter(Boolean).join(' · ')
}
</script>
