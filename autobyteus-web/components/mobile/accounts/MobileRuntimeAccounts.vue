<template>
  <!-- autobyteus-902: one runtime's accounts, the lines of the desktop's Agent Runtimes page (autobyteus-498): the email,
       green when in use, Switch right after the longest one. On the phone an email wraps and is never cut, what a line says
       of its sign-in stands under it, and a line that can be switched to is one button. -->
  <section class="py-3" :aria-labelledby="titleId" :data-testid="`mobile-accounts-${runtime.runtimeKind}`">
    <h2 :id="titleId" class="px-4 text-base font-semibold leading-6 text-slate-900">{{ name }}</h2>

    <p v-if="bare" class="mt-1 flex min-h-[2.75rem] items-center gap-2.5 px-4 text-base" :class="BARE[bare].text" :role="bare === 'checking' ? 'status' : undefined" :data-testid="`mobile-account-${bare}`">
      <span v-if="BARE[bare].dot" class="h-2 w-2 flex-shrink-0 rounded-full" :class="BARE[bare].dot" aria-hidden="true" />
      <template v-if="bare === 'notNeeded'"><span aria-hidden="true">–</span><span class="sr-only">{{ t(BARE[bare].says) }}</span></template>
      <template v-else>{{ t(BARE[bare].says) }}</template>
    </p>
    <p v-else-if="!runtime.accounts.length" class="mt-1 flex min-h-[2.75rem] items-center gap-2.5 px-4 text-base text-slate-500" data-testid="mobile-account-none">
      <span class="h-2 w-2 flex-shrink-0 rounded-full bg-slate-400" aria-hidden="true" />{{ t('settings.agentRuntimes.signIn.notSignedIn') }}
    </p>
    <ul v-else class="mobile-accounts-lines mt-1" :aria-label="t('settings.agentRuntimes.accounts.listLabel', { name })">
      <li v-for="account in runtime.accounts" :key="account.id" class="mobile-accounts-line" :data-active="lookOf(account) === 'used' ? 'true' : 'false'" :data-testid="`mobile-account-${account.id}`">
        <component
          :is="canSwitch(account) ? 'button' : 'div'"
          class="mobile-accounts-line min-h-[2.75rem] px-4 py-2.5 text-left text-base leading-6"
          :class="canSwitch(account) ? 'active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500' : ''"
          v-bind="canSwitch(account) ? { type: 'button', 'aria-label': t('settings.agentRuntimes.accounts.switchAria', { who: nameOf(account), name }), 'data-testid': 'mobile-account-switch' } : {}"
          @click="canSwitch(account) && $emit('switch', account.id)"
        >
          <span class="mt-2 h-2 w-2 self-start rounded-full" :class="LOOKS[lookOf(account)].dot" aria-hidden="true" />
          <span class="min-w-0">
            <span v-if="saysInUse(account)" class="sr-only">{{ t('settings.agentRuntimes.accounts.inUse') }}: </span>
            <span class="block [overflow-wrap:anywhere]" :class="[LOOKS[lookOf(account)].text, !lost && lookOf(account) !== 'other' ? 'font-medium' : '']">{{ emailOf(account) }}<span v-if="organizationOf(account)" class="font-normal"> · {{ organizationOf(account) }}</span></span>
            <span v-if="signInText(account)" class="block text-sm leading-5" :class="saysInUse(account) && account.state === 'SIGNED_OUT' ? 'text-amber-700' : 'text-slate-500'">{{ signInText(account) }}</span>
          </span>
          <span v-if="pending && !lost && pending.accountId === account.id" class="flex items-center gap-1.5 whitespace-nowrap pl-4 text-slate-500" role="status">
            <Icon icon="heroicons:arrow-path-20-solid" class="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{{ t('mobile.accounts.switching') }}
          </span>
          <!-- The first check since the node started: Switch comes here when the sign-in is known -->
          <span v-else-if="unchecked(account) && !account.active && account.email" class="whitespace-nowrap pl-4 text-slate-500" role="status">{{ t('settings.agentRuntimes.checking') }}</span>
          <span v-else-if="canSwitch(account)" class="whitespace-nowrap pl-4 font-medium text-blue-700" aria-hidden="true">{{ t('settings.agentRuntimes.accounts.switch') }}</span>
        </component>
      </li>
    </ul>

    <!-- What the last switch did, in the place of the desktop's note. Not again that agents were stopped: the question said it. -->
    <div v-if="noteLines.length" class="break-words pb-1 pl-[2.125rem] pr-4 pt-1 text-sm leading-5 text-slate-600" role="status" :data-testid="`mobile-accounts-note-${runtime.runtimeKind}`">
      <p v-for="line in noteLines" :key="line" class="[&+p]:mt-1">{{ line }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { Icon } from '@iconify/vue';
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts';
import { accountLook, accountName, sharedEmailOrganization, type RuntimeAccountLook } from '~/components/settings/agent-runtimes/agentRuntimesPresentation';
import type { MobileAccountIdentity, MobilePendingSwitch, MobileSwitchNote } from '~/composables/mobile/useMobileAccounts';
import { useLocalization } from '~/composables/useLocalization';
import type { RuntimeAccountsStatus } from '~/types/agentRuntimes';

type Account = RuntimeAccountsStatus['accounts'][number];

const props = defineProps<{ runtime: RuntimeAccountsStatus; pending: MobilePendingSwitch | null; note: MobileSwitchNote | null }>();
defineEmits<{ (event: 'switch', accountId: string): void }>();

const { t } = useLocalization();
const titleId = `mobile-accounts-title-${useId()}`;
const name = computed(() => agentRuntimeName(props.runtime.runtimeKind));
/** A switch whose answer was lost: until the node is read again, no line says that it is in use. */
const lost = computed(() => props.pending?.lost === true);
/** Not read yet: the node just started, or this sign-in's check still runs. */
const unchecked = (account: Account): boolean =>
  account.state === 'CHECKING' || (!props.runtime.installed && props.runtime.checkedAt === null);

/** One line in place of the accounts, in the desktop's words and colours, or null where the accounts are listed. */
const BARE = {
  checking: { dot: 'bg-slate-400', text: 'text-slate-500', says: 'settings.agentRuntimes.checking' },
  unreadable: { dot: 'bg-slate-400', text: 'text-slate-500', says: 'settings.agentRuntimes.accounts.notChecked' },
  signedIn: { dot: 'bg-green-600', text: 'text-slate-700', says: 'settings.agentRuntimes.signIn.signedIn' },
  signedOut: { dot: 'bg-amber-500', text: 'text-amber-700', says: 'settings.agentRuntimes.signIn.notSignedIn' },
  signInUnknown: { dot: 'bg-slate-400', text: 'text-slate-500', says: 'settings.agentRuntimes.signIn.unknown' },
  notNeeded: { dot: '', text: 'text-slate-400', says: 'settings.agentRuntimes.signIn.notApplicable' },
} as const;
const bare = computed<keyof typeof BARE | null>(() => {
  const { accountsMode, accounts, installed } = props.runtime;
  if (accountsMode === 'UNREADABLE') return 'unreadable';
  const relayed = accountsMode === 'STATE_ONLY';
  if (accounts.some(unchecked) && (relayed || !accounts.some((account) => account.email))) return 'checking';
  // Installed, and no account of it needs a sign-in (Codex with another provider).
  if (installed && accounts.length && accounts.every((account) => account.state === 'NOT_APPLICABLE')) return 'notNeeded';
  if (!relayed) return null;
  const state = accounts[0]?.state;
  return state === 'SIGNED_IN' ? 'signedIn' : state === 'SIGNED_OUT' ? 'signedOut' : 'signInUnknown';
});

/** The desktop page's colours: green in use, amber in use but signed out, dark in use but not read, grey every other one. */
const LOOKS: Readonly<Record<RuntimeAccountLook, { dot: string; text: string }>> = {
  used: { dot: 'bg-green-600', text: 'text-green-700' },
  ended: { dot: 'bg-amber-500', text: 'text-amber-700' },
  unread: { dot: 'bg-slate-400', text: 'text-slate-700' },
  other: { dot: 'bg-slate-400', text: 'text-slate-500' },
};
/** Never signed in: the node lists the user's own sign-in without an email. Nothing has ended. */
const neverSignedIn = (account: Account) => !account.email && account.state === 'SIGNED_OUT';
const lookOf = (account: Account): RuntimeAccountLook => {
  if (lost.value) return 'unread';
  if (unchecked(account)) return account.active && account.email ? 'unread' : 'other';
  return neverSignedIn(account) ? 'other' : accountLook(account);
};
/** What a screen reader hears where the colour shows the account in use. */
const saysInUse = (account: Account) => !lost.value && account.active && !neverSignedIn(account);
const canSwitch = (account: Account): boolean => !props.pending && !unchecked(account) && !account.active
  && account.state === 'SIGNED_IN' && signingInOn.value !== account.id;
const signingInOn = computed(() => {
  const operation = props.runtime.operation;
  return operation?.kind === 'SIGN_IN' && operation.state === 'RUNNING' ? operation.accountId : null;
});

const organizationOf = (who: MobileAccountIdentity) => sharedEmailOrganization(props.runtime.accounts, who);
/** An account in a sentence; `unknown`: what to call one without an email. */
const nameOf = (who: MobileAccountIdentity, unknown: 'this' | 'previous' = 'this') =>
  accountName(props.runtime.accounts, who, t(`settings.agentRuntimes.accounts.${unknown}Account`));
const emailOf = (account: Account): string => account.email ?? t(
  unchecked(account) ? 'settings.agentRuntimes.checking'
    : neverSignedIn(account) ? 'settings.agentRuntimes.signIn.notSignedIn'
      : account.state === 'UNKNOWN' ? 'settings.agentRuntimes.accounts.notChecked' : 'settings.agentRuntimes.accounts.emailUnknown');
/** Signing in is on the computer, so a line only says that it is needed. */
const signInText = (account: Account): string => {
  if (unchecked(account)) return '';
  if (signingInOn.value === account.id) return t('settings.agentRuntimes.signIn.signingIn');
  if (!account.email) return '';
  if (account.state === 'SIGNED_OUT') return t('settings.agentRuntimes.signIn.notSignedIn');
  return account.state === 'UNKNOWN' ? t('settings.agentRuntimes.accounts.notChecked') : '';
};

const noteLines = computed<string[]>(() => {
  if (lost.value) return [t('mobile.accounts.note.checking')];
  const note = props.note;
  switch (note?.kind) {
    case undefined: return [];
    case 'switched': {
      const from = nameOf(note.from, 'previous');
      return [
        t('settings.agentRuntimes.accounts.note.switched', { who: nameOf(note.who) }),
        note.notStopped === 1 ? t('settings.agentRuntimes.accounts.note.notStopped.one', { who: from })
          : note.notStopped > 1 ? t('settings.agentRuntimes.accounts.note.notStopped.other', { who: from, count: note.notStopped }) : '',
        props.runtime.runtimeKind === 'claude_agent_sdk' ? t('settings.agentRuntimes.accounts.note.mcp', { who: from }) : '',
      ].filter(Boolean);
    }
    case 'answerLost': return [t('mobile.accounts.note.answerLost', { active: nameOf(note.active, 'previous') })];
    case 'ended': return [t('mobile.accounts.note.ended', { who: nameOf(note.who) })];
    case 'unread': return [t('settings.agentRuntimes.accounts.note.unread', { who: nameOf(note.who), active: nameOf(note.active, 'previous') })];
    case 'busy': return [t('mobile.accounts.note.busy', { name: name.value })];
    default: return [t('settings.agentRuntimes.accounts.note.failed')];
  }
});
</script>

<style scoped>
/* One grid for all lines, its columns as wide as their content, so Switch stands right after the longest email. The last
   column holds a line's right padding. */
.mobile-accounts-lines { display: grid; grid-template-columns: auto minmax(0, max-content) auto minmax(1rem, 1fr); }
.mobile-accounts-line { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; }
.mobile-accounts-line > span:first-child { margin-right: 0.625rem; }
</style>
