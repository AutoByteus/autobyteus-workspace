import { computed, onScopeDispose, reactive, readonly, ref, shallowRef, watch } from 'vue';
import type { ApolloError } from '@apollo/client/core';
import { CheckAgentRuntimes, UseAgentRuntimeAccount } from '~/graphql/mutations/agentRuntimesMutations';
import { AgentRuntimeAccounts } from '~/graphql/queries/agentRuntimesQueries';
import { forgetNodeRuntimeReading } from '~/services/runContinuation/nodeRuntimeReading';
import type { RuntimeAccount, RuntimeAccountsStatus } from '~/types/agentRuntimes';
import { getApolloClient } from '~/utils/apolloClient';

/**
 * The accounts of the paired node's runtimes, on the phone (autobyteus-902). The node decides; the phone never infers a
 * switch from its own request. While the Accounts screen is open, or a switch is unsettled, and the page is visible, the
 * node is read again 3 s after each reading. A switch is settled only by a reading begun after its answer was known, or,
 * when the answer was lost, by one that also says that no account change runs.
 */
const POLL_MS = 3000;
/** A reading or a check the node hasn't answered by then is given up, and its request ended. */
const LIMIT_MS = 5000;

export type MobileAccountsLink = 'loading' | 'ready' | 'unreachable';
export type MobileAccountIdentity = Pick<RuntimeAccount, 'email' | 'organization'>;
/** A switch sent and not settled yet. `lost`: its answer didn't arrive, so nothing is claimed until the node says. */
export type MobilePendingSwitch = Readonly<{ accountId: string; who: MobileAccountIdentity; lost: boolean }>;
/** What a settled switch came to. `from`: in use before it; `active`: in use in the reading that settled it. */
export type MobileSwitchNote =
  | Readonly<{ kind: 'switched'; who: MobileAccountIdentity; from: MobileAccountIdentity; notStopped: number }>
  | Readonly<{ kind: 'answerLost'; active: MobileAccountIdentity }>
  | Readonly<{ kind: 'unread'; who: MobileAccountIdentity; active: MobileAccountIdentity }>
  | Readonly<{ kind: 'ended'; who: MobileAccountIdentity }>
  | Readonly<{ kind: 'busy' | 'failed' }>;

/** The node's answer to a switch (`code` null: it switched), or `lost`. */
type Answer = 'lost' | Readonly<{ code: string | null; notStopped: number }>;
type Switch = {
  sent: number; accountId: string; who: MobileAccountIdentity; from: MobileAccountIdentity;
  answer: Answer | null; quiet: number;
};
/** `heard`: each pending switch and what was known of its answer when the reading began. */
type Reading = { abort: AbortController; first: boolean; heard: Array<[kind: string, sent: number, answer: Answer | null]> };

const activeOf = (rows: readonly RuntimeAccountsStatus[], kind: string) =>
  rows.find((row) => row.runtimeKind === kind)?.accounts.find((account) => account.active);
const identityOf = ({ email, organization }: MobileAccountIdentity): MobileAccountIdentity => ({ email, organization });

/** The note for a settled switch: the first row that fits. */
const noteOf = (sent: Switch, answer: Answer, active: RuntimeAccountsStatus['accounts'][number] | undefined): MobileSwitchNote | null => {
  if (!active) return null;
  if (active.id === sent.accountId) {
    return { kind: 'switched', who: sent.who, from: sent.from, notStopped: answer === 'lost' ? 0 : answer.notStopped };
  }
  if (answer === 'lost') return { kind: 'answerLost', active: identityOf(active) };
  if (answer.code === null) return null; // The node switched; another device switched since.
  if (answer.code === 'ACCOUNT_NOT_SIGNED_IN') return { kind: 'ended', who: sent.who };
  if (answer.code === 'ACCOUNT_SIGN_IN_UNREADABLE') return { kind: 'unread', who: sent.who, active: identityOf(active) };
  return { kind: answer.code === 'AGENT_RUNTIME_BUSY' ? 'busy' : 'failed' };
};

/** The answer, or a rejection after `LIMIT_MS`, when the request is aborted too. */
const answered = async <T>(abort: AbortController, send: () => Promise<T>): Promise<T> => {
  let limit: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([send(), new Promise<never>((_, reject) => {
      limit = setTimeout(() => { abort.abort(); reject(new Error('The node did not answer in time.')); }, LIMIT_MS);
    })]);
  } finally {
    clearTimeout(limit);
  }
};

export function useMobileAccounts(options: { open: () => boolean; pageVisible: () => boolean }) {
  const rows = shallowRef<RuntimeAccountsStatus[]>([]);
  const link = ref<MobileAccountsLink>('loading');
  const checkRequested = ref(false);
  const pending = reactive<Record<string, Switch>>({});
  const notes = reactive<Record<string, MobileSwitchNote & { activeId: string }>>({});

  let reading: Reading | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let missed = 0;
  /** The next reading is the first since the screen opened or the page came back: one miss is enough. */
  let first = false;
  let readAgain = false;
  let switches = 0;
  let disposed = false;

  const wanted = () => !disposed && options.pageVisible() && (options.open() || Object.keys(pending).length > 0);

  const stopReading = () => {
    clearTimeout(timer);
    reading?.abort.abort();
    reading = null;
    readAgain = false;
  };

  const settle = (kind: string, sent: Switch, answer: Answer, active: ReturnType<typeof activeOf>) => {
    delete pending[kind];
    const note = noteOf(sent, answer, active);
    if (note) notes[kind] = { ...note, activeId: active!.id };
    forgetNodeRuntimeReading();
  };

  const take = (next: RuntimeAccountsStatus[], done: Reading) => {
    missed = 0;
    rows.value = next;
    link.value = 'ready';
    // A note never contradicts the list.
    for (const [kind, note] of Object.entries(notes)) if (activeOf(next, kind)?.id !== note.activeId) delete notes[kind];
    for (const [kind, sentId, heard] of done.heard) {
      const sent = pending[kind];
      if (sent?.sent !== sentId) continue;
      const changing = next.find((row) => row.runtimeKind === kind)?.accountChangeInProgress ?? false;
      if (heard === null) {
        // Nothing heard of it, and twice the node says that no change runs: the answer won't come.
        if (sent.answer === null && (sent.quiet = changing ? 0 : sent.quiet + 1) >= 2) sent.answer = 'lost';
      } else if (sent.answer === heard && (heard !== 'lost' || !changing)) {
        settle(kind, sent, heard, activeOf(next, kind));
      }
    }
  };

  const miss = (done: Reading) => {
    if (!done.first && ++missed < 2) return;
    link.value = 'unreachable';
    for (const sent of Object.values(pending)) sent.answer ??= 'lost';
  };

  const read = async (): Promise<void> => {
    clearTimeout(timer);
    const current: Reading = {
      abort: new AbortController(), first,
      heard: Object.entries(pending).map(([kind, sent]) => [kind, sent.sent, sent.answer]),
    };
    first = false;
    readAgain = false;
    reading = current;
    let next: RuntimeAccountsStatus[] | null = null;
    try {
      const { data, errors } = await answered(current.abort, () => getApolloClient().query({
        query: AgentRuntimeAccounts, fetchPolicy: 'no-cache',
        // Its own request, so that it is begun after what it is to show, and one that ends when given up.
        context: { queryDeduplication: false, fetchOptions: { signal: current.abort.signal } },
      }));
      if (!errors?.length) next = data.agentRuntimes as RuntimeAccountsStatus[];
    } catch { /* A miss. */ }
    if (reading !== current) return; // Given up: the page was hidden, or the screen opened again.
    reading = null;
    if (next) take(next, current); else miss(current);
    if (!wanted()) return;
    if (readAgain) void read(); else timer = setTimeout(() => void read(), POLL_MS);
  };

  /** Reads at once, or right after the reading that runs. */
  const readNow = () => {
    if (!wanted()) return;
    if (reading) readAgain = true; else void read();
  };

  const readAfresh = () => {
    stopReading();
    missed = 0;
    first = true;
    if (wanted()) void read();
  };

  /** Checks every sign-in on the node, as the desktop's page does; the readings show what it finds. */
  const check = async (): Promise<void> => {
    if (checkRequested.value) return;
    checkRequested.value = true;
    const abort = new AbortController();
    try {
      await answered(abort, () => getApolloClient().mutate({
        mutation: CheckAgentRuntimes, context: { fetchOptions: { signal: abort.signal } },
      }));
    } catch { /* The readings say what the node knows. */ }
    checkRequested.value = false;
    readNow();
  };

  /** `lost`: the request failed without the node's reply. A GraphQL error is the node's reply. */
  const send = async (runtimeKind: string, accountId: string): Promise<Answer> => {
    try {
      const { data } = await getApolloClient().mutate({ mutation: UseAgentRuntimeAccount, variables: { runtimeKind, accountId } });
      const result = data?.useAgentRuntimeAccount;
      return { code: result ? result.code : 'ACCOUNT_ACTION_FAILED', notStopped: result?.agentsNotStopped ?? 0 };
    } catch (error) {
      return (error as ApolloError).graphQLErrors?.length ? { code: 'ACCOUNT_ACTION_FAILED', notStopped: 0 } : 'lost';
    }
  };

  const switchTo = async (runtimeKind: string, accountId: string): Promise<void> => {
    const accounts = rows.value.find((row) => row.runtimeKind === runtimeKind)?.accounts;
    const who = accounts?.find((account) => account.id === accountId);
    const from = accounts?.find((account) => account.active);
    if (pending[runtimeKind] || !who || !from) return;
    delete notes[runtimeKind];
    const sentId = ++switches;
    pending[runtimeKind] = { sent: sentId, accountId, who: identityOf(who), from: identityOf(from), answer: null, quiet: 0 };
    const answer = await send(runtimeKind, accountId);
    const sent = pending[runtimeKind];
    if (sent?.sent !== sentId) return; // Settled already: a late answer is never a newer switch's.
    sent.answer = answer;
    if (answer !== 'lost') readNow();
  };

  watch(() => options.open(), (open) => {
    if (!open) {
      for (const kind of Object.keys(notes)) delete notes[kind];
      if (!wanted()) stopReading();
      return;
    }
    // A list from before is never shown as current.
    if (!Object.keys(pending).length) {
      rows.value = [];
      link.value = 'loading';
    }
    readAfresh();
    void check();
  }, { immediate: true });
  watch(() => options.pageVisible(), (visible) => { if (visible) readAfresh(); else stopReading(); });
  onScopeDispose(() => { disposed = true; stopReading(); });

  /** Without DeepSeek Harness (a key, no accounts) and without a runtime a check found missing. */
  const runtimes = computed(() => rows.value.filter((row) => row.runtimeKind !== 'deepseek_harness' && (row.installed || row.checkedAt === null)));

  return {
    runtimes,
    link: readonly(link),
    /** A check was asked for, or runs on the node. */
    checking: computed(() => checkRequested.value || (link.value === 'ready' && runtimes.value.some((row) => row.checkInProgress))),
    pending: computed<Record<string, MobilePendingSwitch>>(() => Object.fromEntries(Object.entries(pending)
      .map(([kind, { accountId, who, answer }]) => [kind, { accountId, who, lost: answer === 'lost' }]))),
    notes: readonly(notes) as Readonly<Record<string, MobileSwitchNote>>,
    check,
    switchTo,
  };
}
