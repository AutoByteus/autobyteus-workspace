import type {
  ApplicationAgentConversationEntry,
  ApplicationAgentConversationEntryV2,
  ApplicationAgentStreamEvent,
  ApplicationAgentTurnFailureFacts,
} from "@autobyteus/application-sdk-contracts";

type Entry = ApplicationAgentConversationEntry | ApplicationAgentConversationEntryV2;
export type TurnFailure = ApplicationAgentTurnFailureFacts & { turnId: string; message: string };

/** One step of the agent's activity: a tool call, named by the app (`describeStep`). */
export type ActivityStep = { id: string; label: string; state: "running" | "done" | "failed" };

/**
 * Where an item comes from. `history`: the stored conversation (replaced at every settle). `live`: the current turn as
 * it streams, replaced by the stored turn when it settles (`turn` is the live turn's number). `local`: the page's own
 * (a note, a "Stopped" line, a refused send), kept across settles in time order. `pending`: a message sent and not yet in
 * the stored history.
 */
export type ChatItemOrigin =
  | { from: "history" }
  | { from: "live"; turn: number }
  | { from: "local" }
  | { from: "pending" };

export type ChatItem = ChatItemOrigin & { id: string; at: string | null } & (
  | { kind: "user"; text: string; queued: boolean }
  | { kind: "agent"; text: string; streaming: boolean }
  | { kind: "activity"; turnId: string | null; steps: ActivityStep[]; open: boolean }
  | { kind: "note"; text: string; action: { label: string; run: () => void } | null }
  | { kind: "notice"; label: string; text: string }
  | { kind: "error"; title: string; reason: string; retry: string | null; failure?: TurnFailure }
  | { kind: "stopped" }
);

export type AgentChatStep = { toolName: string; arguments: Record<string, unknown> | null };
export type AgentChatErrorDescription = { title: string; reason: string };
export type AgentChatPresenters = {
  describeStep: (step: AgentChatStep) => string;
  presentUserMessage: (message: { text: string; isFirst: boolean }) => string;
  describeError: (error: { message: string; during: "send" | "turn" }) => AgentChatErrorDescription;
};

export const defaultErrorDescription = (error: { message: string; during: "send" | "turn" }): AgentChatErrorDescription => ({
  title: error.during === "send" ? "The agent couldn't start" : "The agent couldn't finish",
  reason: error.message,
});

let sequence = 0;
export const nextChatItemId = (): string => `abc-${++sequence}`;
const now = (): string => new Date().toISOString();

const stepState = (outcome: string): ActivityStep["state"] =>
  outcome === "RUNNING" ? "running" : outcome === "SUCCEEDED" ? "done" : "failed";

/**
 * A history page as chat items: a person's messages, replies, the turn's tool calls folded into one activity per turn,
 * and a failed turn with its facts when available. `firstPage`: the page starts the
 * conversation, so its first person's message is the conversation's first.
 */
export const historyToItems = (
  entries: readonly Entry[],
  presenters: AgentChatPresenters,
  firstPage: boolean,
): ChatItem[] => {
  const items: ChatItem[] = [];
  let seenUser = false;
  let lastUserText: string | null = null;
  for (const entry of entries) {
    const base = { from: "history" as const, id: entry.entryId, at: entry.at };
    if (entry.kind === "USER_MESSAGE") {
      const text = presenters.presentUserMessage({ text: entry.text, isFirst: firstPage && !seenUser });
      seenUser = true;
      lastUserText = text;
      items.push({ ...base, kind: "user", text, queued: false });
    } else if (entry.kind === "AGENT_TEXT") {
      items.push({ ...base, kind: "agent", text: entry.text, streaming: false });
    } else if (entry.kind === "TOOL_CALL") {
      const step = { id: entry.invocationId, label: presenters.describeStep(entry), state: stepState(entry.outcome) };
      const last = items[items.length - 1];
      if (last?.kind === "activity" && last.turnId === entry.turnId) last.steps.push(step);
      else items.push({ ...base, kind: "activity", turnId: entry.turnId, steps: [step], open: false });
    } else if (entry.kind === "NOTICE") {
      const changed = entry.notice === "MODEL_CHANGED";
      items.push({ ...base, kind: "notice", label: changed ? "Agent runtime changed" : "Continued after an error",
        text: changed ? entry.text : "" });
    } else {
      const description = presenters.describeError({ message: entry.message, during: "turn" });
      const failure = "failure" in entry ? { ...entry.failure, turnId: entry.turnId, message: entry.message } : undefined;
      items.push({ ...base, kind: "error", ...description, retry: lastUserText, failure });
    }
  }
  return items;
};

/**
 * The chat's items and the live turn (DS-F4): the stored history is the truth; live events draw the current turn until
 * it settles; the page's own items stay where they happened.
 */
export class AgentChatModel {
  items: ChatItem[] = [];
  working = false;
  switching = false;
  /** The live turn's number: a settle replaces the live items of the turns up to the one it read. */
  turn = 0;

  constructor(private readonly presenters: AgentChatPresenters) {}

  /** Replaces the stored part with the newest page; keeps live items of a later turn, local items and pending messages. */
  settle(entries: readonly Entry[], firstPage: boolean, settledTurn: number, earlier: ChatItem[] = []): void {
    const history = [...earlier, ...historyToItems(entries, this.presenters, firstPage)];
    const storedUsers = history.filter((item) => item.kind === "user").map((item) => item.kind === "user" ? item.text : "");
    const kept = this.items.filter((item) => {
      if (item.from === "local") return true;
      if (item.from === "live") return item.turn > settledTurn;
      if (item.from === "pending" && item.kind === "user") {
        const index = storedUsers.lastIndexOf(item.text);
        if (index < 0) return true;
        storedUsers.splice(index, 1);
        return false;
      }
      return false;
    });
    this.items = history;
    for (const item of kept) this.insertByTime(item);
  }

  /** Earlier stored items, before the first stored one. */
  prependHistory(items: ChatItem[]): void { this.items.unshift(...items); }

  private insertByTime(item: ChatItem): void {
    if (item.from !== "local" || !item.at) { this.items.push(item); return; }
    let index = this.items.length;
    while (index > 0) {
      const before = this.items[index - 1]!;
      if (before.from !== "history" || !before.at || before.at <= item.at) break;
      index -= 1;
    }
    this.items.splice(index, 0, item);
  }

  addPendingMessage(text: string): ChatItem {
    const item: ChatItem = { from: "pending", id: nextChatItemId(), at: now(), kind: "user", text, queued: this.working };
    this.items.push(item);
    return item;
  }

  remove(item: ChatItem): void { this.items = this.items.filter((candidate) => candidate !== item); }

  addLocal(item: { kind: "note"; text: string; action: { label: string; run: () => void } | null }
    | { kind: "error"; title: string; reason: string; retry: string | null } | { kind: "stopped" }): void {
    this.items.push({ from: "local", id: nextChatItemId(), at: now(), ...item } as ChatItem);
  }

  /** One live event of the conversation. Answers whether the turn ended (the caller settles it from history). */
  apply(event: ApplicationAgentStreamEvent): "turn_ended" | null {
    const live = { from: "live" as const, turn: this.turn, id: nextChatItemId(), at: now() };
    switch (event.type) {
      case "TURN_STARTED":
        this.turn += 1;
        this.working = true;
        for (const item of this.items) if (item.kind === "user") item.queued = false;
        return null;
      case "TEXT_DELTA": {
        // The app's notes that arrived while the reply streams stay after it (as after the settle): the reply goes on.
        const last = [...this.items].reverse().find((item) => !(item.kind === "note" && item.from === "local"));
        if (last?.kind === "agent" && last.streaming) last.text += event.delta;
        else this.items.push({ ...live, kind: "agent", text: event.delta, streaming: true });
        return null;
      }
      case "TOOL_STARTED":
      case "TOOL_FINISHED": {
        this.endStreaming();
        const state = event.type === "TOOL_STARTED" ? "running" : event.outcome === "SUCCEEDED" ? "done" : "failed";
        const existing = this.items.flatMap((item) => (item.kind === "activity" ? item.steps : []))
          .find((step) => step.id === event.invocationId);
        if (existing) { existing.state = state; return null; }
        const label = this.presenters.describeStep({
          toolName: event.toolName, arguments: event.type === "TOOL_STARTED" ? event.arguments : null,
        });
        const last = this.items[this.items.length - 1];
        const group = last?.kind === "activity" && last.from === "live" ? last : null;
        if (group) group.steps.push({ id: event.invocationId, label, state });
        else this.items.push({ ...live, kind: "activity", turnId: null, steps: [{ id: event.invocationId, label, state }], open: false });
        return null;
      }
      case "ERROR": {
        // The failed turn's end (contract A, "Turn ends"): the history's TURN_FAILURE entry replaces this line at the settle.
        this.endTurn();
        const retry = [...this.items].reverse().find((item) => item.kind === "user");
        this.items.push({ ...live, kind: "error", ...this.presenters.describeError({ message: event.message, during: "turn" }),
          retry: !this.switching && retry?.kind === "user" ? retry.text : null });
        return "turn_ended";
      }
      case "TURN_COMPLETED":
        this.endTurn();
        return "turn_ended";
      case "TURN_INTERRUPTED":
        this.endTurn();
        this.addLocal({ kind: "stopped" });
        return "turn_ended";
      default:
        return null;
    }
  }

  /** The turn ended without its events (the conversation ended): running steps failed, nothing streams. */
  endTurn(): void {
    this.working = false;
    this.endStreaming();
    for (const item of this.items) if (item.kind === "activity") for (const step of item.steps) if (step.state === "running") step.state = "failed";
  }

  private endStreaming(): void {
    for (const item of this.items) if (item.kind === "agent") item.streaming = false;
  }

  /** What the agent does now: its running step, "Writing…" while it streams, or null. */
  currentStep(): string | null {
    for (let index = this.items.length - 1; index >= 0; index -= 1) {
      const item = this.items[index]!;
      if (item.kind === "activity") return item.steps.find((step) => step.state === "running")?.label ?? null;
      if (item.kind === "agent" && item.streaming) return "Writing…";
    }
    return null;
  }
}
