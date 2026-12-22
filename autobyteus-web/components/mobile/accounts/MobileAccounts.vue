<template>
  <!-- autobyteus-902 (UIS-002): the accounts of the paired node, a screen like Applications: the 48 px bar (←, Accounts with
       the node's name, Check again), then each runtime with its accounts. Signing in, adding and removing stay on the
       computer. The reading and the switch are `useMobileAccounts`'; this screen only says what it reads. -->
  <section class="fixed inset-0 z-20 flex h-[100dvh] flex-col bg-white text-slate-900" data-testid="mobile-accounts">
    <MobileScreenBar :back="!inPane" :back-label="t('mobile.accounts.back')" @back="$emit('back')">
      <template #title>
        <div class="min-w-0 flex-1 px-2" data-testid="mobile-accounts-heading">
          <h1 class="truncate text-base font-semibold leading-5 text-slate-900" data-testid="mobile-screen-title">{{ t('mobile.accounts.title') }}</h1>
          <p class="truncate text-xs leading-4 text-slate-500" data-testid="mobile-accounts-node">{{ nodeName }}</p>
        </div>
      </template>
      <template #actions>
        <button v-if="link === 'ready'" type="button" class="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-slate-500 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :aria-label="t(checking ? 'settings.agentRuntimes.checking' : 'settings.agentRuntimes.checkAgain')" data-testid="mobile-accounts-check" @click="check()">
          <Icon icon="heroicons:arrow-path-20-solid" class="h-6 w-6" :class="checking ? 'animate-spin motion-reduce:animate-none' : ''" aria-hidden="true" />
        </button>
      </template>
    </MobileScreenBar>

    <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-testid="mobile-accounts-scroll">
      <div v-if="link === 'loading'" class="animate-pulse px-4 pt-4 motion-reduce:animate-none" role="status" :aria-label="t('mobile.accounts.loading')" data-testid="mobile-accounts-loading">
        <div v-for="n in 4" :key="n" class="mb-7 space-y-3"><span class="block h-4 w-2/5 rounded bg-slate-100" /><span class="block h-3.5 w-3/5 rounded bg-slate-100" /></div>
      </div>

      <!-- The node doesn't answer: no list from before is shown as if it were current -->
      <div v-else-if="link === 'unreachable'" class="flex flex-col items-center px-8 pb-8 pt-24 text-center" role="alert" data-testid="mobile-accounts-unreachable">
        <Icon icon="heroicons:exclamation-triangle-20-solid" class="h-8 w-8 text-slate-400" aria-hidden="true" />
        <p class="mt-3 text-base font-semibold">{{ t(accessOff ? 'mobile.accounts.accessOff' : 'mobile.accounts.cantReach', { node: nodeName }) }}</p>
        <p v-for="line in unknownSwitches" :key="line" class="mt-1 max-w-xs text-sm leading-5 text-slate-500 [overflow-wrap:anywhere]" data-testid="mobile-accounts-not-known">{{ line }}</p>
        <button type="button" class="mt-4 h-12 rounded-xl border border-slate-300 px-6 text-sm font-semibold text-slate-700 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60" :disabled="checking" data-testid="mobile-accounts-retry" @click="retry">{{ t(checking ? 'settings.agentRuntimes.checking' : 'mobile.accounts.retry') }}</button>
      </div>

      <div v-else class="pb-8 pt-1" data-testid="mobile-accounts-list">
        <MobileRuntimeAccounts
          v-for="runtime in runtimes" :key="runtime.runtimeKind" :runtime="runtime"
          :pending="pending[runtime.runtimeKind] ?? null" :note="notes[runtime.runtimeKind] ?? null"
          @switch="asking = { kind: runtime.runtimeKind, id: $event }"
        />
        <!-- Not on a relayed node: there the relay signs in -->
        <p v-if="!relayed" class="mx-4 mt-2 border-t border-slate-200 pt-4 text-sm leading-5 text-slate-500" data-testid="mobile-accounts-on-computer">{{ t('mobile.accounts.onComputer') }}</p>
      </div>
    </div>

    <MobileSwitchConfirm
      v-if="question" :name="question.name" :who="question.who" :node-name="nodeName" :running="question.running"
      @cancel="asking = null" @confirm="confirmSwitch"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts';
import MobileRuntimeAccounts from '~/components/mobile/accounts/MobileRuntimeAccounts.vue';
import MobileSwitchConfirm from '~/components/mobile/accounts/MobileSwitchConfirm.vue';
import MobileScreenBar from '~/components/mobile/common/MobileScreenBar.vue';
import { accountName } from '~/components/settings/agent-runtimes/agentRuntimesPresentation';
import type { useMobileAccounts } from '~/composables/mobile/useMobileAccounts';
import { useLocalization } from '~/composables/useLocalization';

const props = defineProps<{
  /** The shell's one reading of the node's accounts, and its switch. */
  accounts: ReturnType<typeof useMobileAccounts>;
  nodeName: string;
  /** The node answers, but Phone access is off. */
  accessOff: boolean;
  /** In the iPad's right pane (the runs stay on the left): no ←. */
  inPane: boolean;
}>();
const emit = defineEmits<{ (event: 'back'): void; (event: 'retry'): void }>();

const { t } = useLocalization();
const { runtimes, link, checking, pending, notes, check, switchTo } = props.accounts;

const relayed = computed(() => runtimes.value.length > 0 && runtimes.value.every((runtime) => runtime.accountsMode === 'STATE_ONLY'));
const thisAccount = () => t('settings.agentRuntimes.accounts.thisAccount');

/** The account a question is open about. */
const asking = ref<{ kind: string; id: string } | null>(null);
const question = computed(() => {
  const runtime = runtimes.value.find((one) => one.runtimeKind === asking.value?.kind);
  const account = runtime?.accounts.find((one) => one.id === asking.value?.id);
  return runtime && account ? {
    name: agentRuntimeName(runtime.runtimeKind),
    who: accountName(runtime.accounts, account, thisAccount()),
    running: runtime.runningAgentCount,
  } : null;
});
const confirmSwitch = (): void => {
  const chosen = asking.value;
  asking.value = null;
  if (chosen) void switchTo(chosen.kind, chosen.id);
};
// The question goes away when the node can no longer be reached.
watch(link, (now) => { if (now !== 'ready') asking.value = null; });

/** While the node can't be reached: what isn't known yet of a switch sent from here. */
const unknownSwitches = computed(() => runtimes.value.flatMap(({ runtimeKind, accounts }) => {
  const sent = pending.value[runtimeKind];
  return sent?.lost
    ? [t('mobile.accounts.notKnown', { name: agentRuntimeName(runtimeKind), who: accountName(accounts, sent.who, thisAccount()), node: props.nodeName })]
    : [];
}));
const retry = (): void => {
  void check();
  emit('retry');
};
</script>
