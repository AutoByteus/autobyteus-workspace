import type { ApplicationAgentConversationModel } from "@autobyteus/application-sdk-contracts";
import type { ApplicationAgentConnection } from "../application-agent-connection.js";
import type { ApplicationClient } from "../application-client.js";
import { CONVERSATION_PAGE_EXPIRED } from "../application-agent-conversation-client.js";
import { languageFor, type ApplicationLanguage } from "../application-language.js";
import { shownLanguageOf } from "../shown-language.js";
import { AGENT_CHAT_WORDS, reasonText } from "./agent-chat-texts.js";
import { voiceInputOf } from "../application-voice-input.js";
import {
  AgentChatModel,
  chatReasonOf,
  type ChatReason,
  historyToItems,
  type AgentChatStep,
} from "./agent-chat-model.js";
import {
  switchingOffered, switchOutcome, continueOutcome, modelRef,
  type AgentChatConversation, type ContinueInput, type ContinueResult,
} from "./conversation-actions.js";
import { ensureAgentChatStyles } from "./agent-chat-styles.js";
import { createAgentChatView, type AgentChatView } from "./agent-chat-view.js";

export type AgentChatOptions = {
  client: ApplicationClient;
  /** The language to show. Default: the language of the client's page. */
  language?: ApplicationLanguage;
  /** The agent's name, in the header and the empty state. */
  agentName: string;
  /** Beside the name: what this conversation is about. */
  subtitle?: string;
  placeholder?: string;
  /** Up to four messages offered in an empty conversation; a tap sends one. */
  suggestions?: string[];
  /** What the launcher is called: its accessible name and tooltip. Default "Chat with the agent". */
  launcherLabel?: string;
  /** The empty conversation's title (default "Ask <agentName>") and line under it. */
  emptyTitle?: string;
  emptyText?: string;
  /** Wide pages: the app's element that makes room for the docked panel (it gets `abc-room` while the panel is open). */
  roomFor?: HTMLElement;
  conversation: AgentChatConversation | null;
};

export type AgentChatTexts = Partial<Pick<AgentChatOptions,
  "agentName" | "placeholder" | "launcherLabel" | "emptyTitle" | "emptyText" | "suggestions">>;

export type AgentChatHandle = {
  open(): void;
  close(): void;
  isOpen(): boolean;
  showLauncher(shown: boolean): void;
  setSubtitle(text: string): void;
  /** Changes the app's texts in place. Omitted keys stay; undefined resets a key (except agentName, which stays). */
  setTexts(texts: AgentChatTexts): void;
  /** Shows another conversation (or none: the empty state, and a message goes to `send` of the next one set). */
  setConversation(conversation: AgentChatConversation | null): void;
  /** A line from the app in the chat (e.g. "2 new leads added" with Show); the page's own, not stored. */
  addNote(note: { text: string; action?: { label: string; run: () => void } }): void;
  dispose(): void;
};

const userPresenter = (current: AgentChatConversation | null) =>
  current?.presentUserMessage ?? ((message: { text: string }) => message.text);

/**
 * `@autobyteus/application-frontend-sdk/agent-chat` (autobyteus-789 DS-F4): a ready-made chat with one of the app's agent
 * conversations. It shows the stored conversation, goes live when the conversation is open, settles every turn from the
 * stored history (so events missed before it connected never leave it wrong), and sends and stops through the app's
 * handlers or the framework's defaults. It adds its one style element to the page the first time it mounts.
 */
export function mountAgentChat(options: AgentChatOptions): AgentChatHandle {
  const doc = document;
  ensureAgentChatStyles(doc);
  const agent = options.client.agentCommunication;
  const language = languageFor(options.client, options.language);
  const shown = () => shownLanguageOf(language.current());
  let conversation: AgentChatConversation | null = null;
  let model = new AgentChatModel(userPresenter(null));
  let generation = 0;
  let latestRead = 0;
  let launch: ApplicationAgentConversationModel | null = null;
  const readFacts = (page: Awaited<ReturnType<typeof agent.readConversation>>) => {
    launch = "version" in page ? page.model : null;
    model.switching = switchingOffered(conversation, page);
  };
  let connection: ApplicationAgentConnection | null = null;
  let releaseConnection: Array<() => void> = [];
  let loaded = false;
  let loadError: ChatReason | null = null;
  let earlier: string | null = null;
  let loadingEarlier = false;
  let ended = true;
  let stopRequested = false;
  let disposed = false;

  const view: AgentChatView = createAgentChatView(doc, {
    ...options,
    shown,
    describeStep: (step: AgentChatStep) => conversation?.describeStep?.(step) ?? step.toolName,
    describeError: ({ during, reason }) => {
      const words = AGENT_CHAT_WORDS[shown()];
      const message = reasonText(reason, words);
      if (during !== "stop" && conversation?.describeError) return conversation.describeError({ during, message });
      return { title: words.error[during], reason: message };
    },
    voiceInput: voiceInputOf(options.client),
    switching: {
      offered: () => model.switching,
      launch: () => launch,
      runnableModels: async (turnId) => agent.switchOptions(conversation!.address, turnId),
      switchModel: async (from, to) => {
        const mine = generation;
        try {
          const result = await agent.switchModel(conversation!.address, { from: modelRef(from), to, turnId: null });
          if (mine === generation && result.outcome === "SWITCHED") {
            if (!conversation!.address.memberAddress) disconnect();
            await settle(true);
            await followSwitched(mine);
          }
          return switchOutcome(result);
        } catch (error) {
          return { outcome: "switch_refused", reason: chatReasonOf(error) };
        }
      },
      continueTurn: async (failure, switchTo) => {
        const current = conversation!;
        const mine = generation;
        const input = { turnId: failure.turnId, from: modelRef(failure), switchTo };
        try {
          const result = await (current.continueTurn ? current.continueTurn(input) : defaultContinue(current, input));
          const outcome = continueOutcome(result);
          if (mine !== generation) return outcome;
          if (result.switched?.outcome === "SWITCHED" && current.continueTurn && !current.address.memberAddress) disconnect();
          if (result.continued?.outcome === "ACCEPTED") {
            model.working = true;
            draw();
            if (current.continueTurn) await connect().catch(() => undefined);
          }
          // Catch fast turns, other devices' claims and a switch that committed even if the continue was refused.
          if (mine === generation) await settle(true);
          await followSwitched(mine);
          return outcome;
        } catch (error) {
          return switchTo ? { outcome: "switch_refused", reason: chatReasonOf(error) } : { outcome: "not_accepted" };
        }
      },
    },
    onSubmit: (text) => { void sendText(text); },
    onStop: () => { void stop(); },
    onRetry: (text) => { void sendText(text); },
    onReload: () => { if (conversation) void load(conversation); },
    onNearTop: () => { void loadEarlier(); },
  });
  const draw = (follow = true): void => {
    if (disposed) return;
    view.draw({
      items: model.items, working: model.working, loaded: loaded || !conversation, loadError,
      loadingEarlier, currentStep: model.currentStep(),
    }, follow);
  };

  const disconnect = (): void => {
    for (const release of releaseConnection.splice(0)) release();
    connection?.close();
    connection = null;
  };

  /**
   * Re-reads the newest page; the stored history replaces the live turns up to now. Earlier pages already shown stay.
   * `catchUp` (the connection just became ready, or there is none): the page's working fact is the truth.
   */
  const settle = async (catchUp = false): Promise<void> => {
    const current = conversation;
    const mine = generation;
    if (!current) return;
    const read = ++latestRead;
    const settledTurn = model.turn;
    try {
      const page = await agent.readConversation(current.address);
      if (mine !== generation || read !== latestRead) return;
      readFacts(page);
      const ids = new Set(page.entries.map((entry) => entry.entryId));
      const older = page.earlier === null ? [] : model.items.filter((item) => item.from === "history" && !ids.has(item.id));
      model.settle(page.entries, page.earlier === null, settledTurn, older);
      if (older.length === 0) earlier = page.earlier;
      ended = page.ended;
      if (model.turn === settledTurn && (catchUp || !connection)) {
        model.working = page.working;
        if (!page.working) model.endTurn();
      }
    } catch {
      // The live view stays; the next settle reads it again.
    }
    draw();
  };

  const connect = async (): Promise<void> => {
    const current = conversation;
    const mine = generation;
    if (!current || (connection && connection.state !== "closed")) { await connection?.ready; return; }
    const next = agent.connect(current.address);
    connection = next;
    releaseConnection = [
      next.onEvent((event) => {
        if (mine !== generation) return;
        if (event.event.type === "TURN_INTERRUPTED") stopRequested = false;
        if (model.apply(event.event) === "turn_ended") {
          if (event.event.type === "TURN_COMPLETED") view.markUnseen();
          void settle();
        }
        draw();
      }),
      next.onClose((close) => {
        if (mine !== generation || connection !== next) return;
        connection = null;
        if (close.reason === "BINDING_ENDED") {
          ended = true;
          if (model.working) model.endTurn();
          if (stopRequested) { stopRequested = false; model.addLocal({ kind: "stopped" }); }
        }
        // Any close, the refused attach (ESTABLISHMENT_FAILED) and a dropped transport included: events may have been
        // missed, so the stored page is the truth (its working fact; a turn that ended shows as stored). Read once; no
        // reconnect. A default send that failed to connect still shows its own error (`sendText`).
        void settle(true);
        draw();
      }),
    ];
    await next.ready;
    if (mine === generation) void settle(true); // catch-up: what happened before the connection was ready
  };

  /**
   * A conversation that has not ended has a connection (autobyteus-98): after a pick or a Continue the page, just read,
   * says which it is. AutoByteus keeps a switched agent's run, so the chat connects again; an older one ends it.
   */
  const followSwitched = async (mine: number): Promise<void> => {
    if (mine === generation && !ended) await connect().catch(() => undefined);
  };

  const load = async (current: AgentChatConversation): Promise<void> => {
    const mine = generation;
    loaded = false;
    loadError = null;
    draw();
    try {
      const page = await agent.readConversation(current.address);
      if (mine !== generation) return;
      readFacts(page);
      model.items = historyToItems(page.entries, userPresenter(current), page.earlier === null);
      model.working = page.working;
      earlier = page.earlier;
      ended = page.ended;
      loaded = true;
      draw();
      if (!ended) await connect().catch(() => undefined);
    } catch (error) {
      if (mine !== generation) return;
      loadError = chatReasonOf(error);
      draw();
    }
  };

  async function loadEarlier(): Promise<void> {
    const current = conversation;
    const mine = generation;
    if (!current || !earlier || loadingEarlier) return;
    loadingEarlier = true;
    draw(false);
    try {
      const page = await agent.readConversation(current.address, { before: earlier });
      if (mine !== generation) return;
      model.prependHistory(historyToItems(page.entries, userPresenter(current), page.earlier === null));
      earlier = page.earlier;
    } catch (error) {
      if (mine === generation && (error as { code?: unknown }).code === CONVERSATION_PAGE_EXPIRED) {
        earlier = null;
        void load(current);
      }
    } finally {
      if (mine === generation) { loadingEarlier = false; draw(false); }
    }
  }

  async function defaultContinue(current: AgentChatConversation, input: ContinueInput): Promise<ContinueResult> {
    const { address } = current;
    const { turnId, from, switchTo } = input;
    const mine = generation;
    const switched = switchTo ? await agent.switchModel(address, { from, to: switchTo, turnId }) : null;
    if (switched && switched.outcome !== "SWITCHED") return { switched, continued: null };
    try {
      if (mine === generation && switched && !address.memberAddress) disconnect();
      await agent.reopen(address);
      if (mine === generation) await connect();
      return { switched, continued: await agent.continueTurn(address, turnId) };
    } catch {
      return { switched, continued: { outcome: "NOT_ACCEPTED", reason: null } };
    }
  }

  const defaultSend = async (current: AgentChatConversation, text: string): Promise<void> => {
    await agent.reopen(current.address);
    await connect();
    await connection!.sendInput({ text });
  };

  async function sendText(text: string): Promise<void> {
    const current = conversation;
    const mine = generation;
    if (!current) return;
    const pending = model.addPendingMessage(text);
    draw();
    try {
      if (current.send) await current.send(text);
      else await defaultSend(current, text);
      if (mine !== generation) return;
      ended = false;
      model.working = true;
      draw();
      if (current.send) await connect().catch(() => undefined);
    } catch (error) {
      if (mine !== generation) return;
      model.remove(pending);
      model.addLocal({ kind: "error", error: { reason: chatReasonOf(error), during: "send" }, retry: text });
      view.restoreInput(text);
    }
    draw();
  }

  async function stop(): Promise<void> {
    const current = conversation;
    if (!current) return;
    stopRequested = true;
    try {
      await (current.stop ? current.stop() : agent.interrupt(current.address));
    } catch (error) {
      stopRequested = false;
      model.addLocal({ kind: "error", error: { reason: chatReasonOf(error), during: "stop" }, retry: null });
      draw();
    }
  }

  /** Unsent text of the conversations not shown, by address ("" for no conversation), while the page is open. */
  const drafts = new Map<string, string>();
  const draftKeyOf = (shown: AgentChatConversation | null): string =>
    shown ? JSON.stringify([shown.address.bindingId, shown.address.memberAddress]) : "";

  /**
   * The box follows the conversation. Text written while no conversation is shown goes to the next one, unless that one
   * has its own. A dictation stays with the box's text: it is cancelled when the box changes to another text.
   */
  const showDraftOf = (next: AgentChatConversation | null): void => {
    const from = draftKeyOf(conversation);
    const to = draftKeyOf(next);
    if (from === to) return;
    const text = view.draft();
    const kept = drafts.get(to);
    drafts.delete(to);
    if (!conversation && kept === undefined && text) return;
    if (conversation || kept !== undefined) view.cancelDictation();
    if (text) drafts.set(from, text);
    view.setDraft(kept ?? "");
  };

  const setConversation = (next: AgentChatConversation | null): void => {
    showDraftOf(next);
    generation += 1;
    disconnect();
    conversation = next;
    launch = null;
    model = new AgentChatModel(userPresenter(next));
    earlier = null;
    loadingEarlier = false;
    stopRequested = false;
    ended = true;
    loadError = null;
    view.resetSteps();
    if (next) void load(next);
    else { loaded = true; draw(); }
  };

  const stopListening = language.onChange(view.drawTexts);
  setConversation(options.conversation);
  return {
    open: () => view.open(),
    close: () => view.close(),
    isOpen: () => view.isOpen(),
    showLauncher: (shown) => view.showLauncher(shown),
    setTexts: view.setTexts,
    setSubtitle: (text) => view.setSubtitle(text),
    setConversation,
    addNote: (note) => { model.addLocal({ kind: "note", text: note.text, action: note.action ?? null }); draw(); },
    dispose: () => {
      disposed = true;
      stopListening();
      generation += 1;
      disconnect();
      view.dispose();
    },
  };
}
