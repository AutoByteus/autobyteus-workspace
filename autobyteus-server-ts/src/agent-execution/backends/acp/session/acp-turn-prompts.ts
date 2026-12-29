import type { SessionUpdate } from "@agentclientprotocol/sdk";
import type { AcpCallsAfterAnswer, AcpPromptNotice } from "../acp-agent-session-profile.js";

export type AcpPromptSignal = Readonly<{ promptId: string; notice: AcpPromptNotice | null }>;
type RunningPrompt = AcpPromptSignal & {
  startedByAgent: boolean; compactCommand: boolean; ended: boolean;
  /** Answer text was its last output: a message taken now makes the agent call its model once more. */
  answered: boolean;
  callsAfterAnswer: AcpCallsAfterAnswer;
};

export const NO_CALLS_AFTER_ANSWER: AcpCallsAfterAnswer = Object.freeze({ count: 0, toolCalled: false });

const startedPrompt = (prompt: AcpPromptSignal, startedByAgent: boolean, compactCommand: boolean): RunningPrompt =>
  ({ ...prompt, startedByAgent, compactCommand, ended: false, answered: false, callsAfterAnswer: NO_CALLS_AFTER_ANSWER });

/**
 * One turn's messages and the agent's prompts that precede them. Starts are FIFO, but an
 * answer (including refusal before a start) belongs to its particular session/prompt request.
 * A message sent into the running turn keeps the turn open until the agent settles it, and,
 * when the agent runs it as a prompt of its own, until that prompt ends. While one is expected,
 * the prompts the agent starts run in this turn: at its start a resent message looks like a wake.
 */
export class AcpTurnPrompts {
  readonly origin: "input" | "provider";
  private sent = 0;
  private unanswered = 0;
  private readonly waitingToRun = new Map<number, boolean>();
  private running: RunningPrompt | null = null;
  private nextPrompt: AcpPromptSignal | null = null;
  /** Messages sent into the running turn that the agent has not settled. */
  private readonly undecided = new Set<string>();
  /** Messages settled to run as prompts of the agent's own that have not ended. */
  private resentToEnd = 0;

  constructor(opener?: AcpPromptSignal) {
    this.origin = opener ? "provider" : "input";
    if (opener) this.running = startedPrompt(opener, true, false);
  }

  /** A join before the last answer brings an already-announced next prompt into this turn. */
  messageSent({ compactCommand }: { compactCommand: boolean }): { request: number; notice: AcpPromptNotice | null } {
    const request = ++this.sent;
    this.unanswered++;
    this.waitingToRun.set(request, compactCommand);
    return { request, notice: this.adoptNextPrompt() };
  }

  /** A message is sent into the running turn. */
  messageJoining(messageId: string): { notice: AcpPromptNotice | null } {
    this.undecided.add(messageId);
    return { notice: this.adoptNextPrompt() };
  }

  /** The message never reached the agent. */
  messageWithdrawn(messageId: string): void {
    this.undecided.delete(messageId);
  }

  messageSettled(messageId: string, outcome: "taken" | "runs_next"): void {
    if (!this.undecided.delete(messageId)) return;
    if (outcome === "runs_next") this.resentToEnd++;
    else this.countCallAfterAnswer();
  }

  /** What the agent just sent. A tool call ends the answer and marks the prompt as one that called a tool. */
  agentSent(kind: SessionUpdate["sessionUpdate"]): void {
    const running = this.running;
    if (!running || running.ended) return;
    if (kind === "agent_message_chunk") {
      running.answered = true;
    } else if (kind === "tool_call") {
      running.answered = false;
      running.callsAfterAnswer = { ...running.callsAfterAnswer, toolCalled: true };
    }
  }

  get callsAfterAnswer(): AcpCallsAfterAnswer {
    return this.running && !this.running.ended ? this.running.callsAfterAnswer : NO_CALLS_AFTER_ANSWER;
  }

  messageAnswered(request: number): void {
    this.waitingToRun.delete(request);
    this.unanswered--;
  }

  /** True only for a newly running prompt of this turn, not repeats or a hand-over. */
  promptRuns(prompt: AcpPromptSignal, startedByAgent: boolean): boolean {
    const current = this.running;
    if (this.nextPrompt || current?.promptId === prompt.promptId || (current && !current.ended)) return false;
    const first = this.waitingToRun.entries().next();
    // The agent's own prompt belongs to a later turn, unless this one still waits for a message.
    if (startedByAgent && first.done && !this.awaitsMessage) {
      this.nextPrompt = prompt;
      return false;
    }
    const compactCommand = !startedByAgent && !first.done && first.value[1];
    if (!startedByAgent && !first.done) this.waitingToRun.delete(first.value[0]);
    this.running = startedPrompt(prompt, startedByAgent, compactCommand);
    return true;
  }

  /** Keep a pending note for hand-over. Only the running agent prompt may show its note now. */
  takeNotice(promptId: string, notice: AcpPromptNotice): boolean {
    if (this.nextPrompt?.promptId === promptId && !this.nextPrompt.notice) {
      this.nextPrompt = { promptId, notice };
      return false;
    }
    const current = this.running;
    if (!current?.startedByAgent || current.ended || current.promptId !== promptId || current.notice) return false;
    this.running = { ...current, notice };
    return true;
  }

  /** True only when this signal ends the agent's own running prompt, not a client's request. */
  promptEnded(promptId: string, mayBeResentMessage: boolean): boolean {
    if (this.nextPrompt?.promptId === promptId) this.nextPrompt = null;
    if (this.running?.promptId !== promptId || this.running.ended) return false;
    this.running.ended = true;
    // Only a settled message is used up: an undecided one waits for its settlement, and with none settled the
    // prompt was a wake that did nothing.
    if (mayBeResentMessage && this.resentToEnd > 0) this.resentToEnd--;
    return this.running.startedByAgent;
  }

  get compactCommand(): boolean | null {
    return this.running && !this.running.ended ? this.running.compactCommand : null;
  }

  get isOver(): boolean {
    return this.unanswered === 0 && !this.awaitsMessage && !(this.running?.startedByAgent && !this.running.ended);
  }

  get next(): AcpPromptSignal | null { return this.nextPrompt; }

  private get awaitsMessage(): boolean { return this.undecided.size > 0 || this.resentToEnd > 0; }

  /** A message taken after answer text brings one more call; messages taken together bring one. */
  private countCallAfterAnswer(): void {
    const running = this.running;
    if (!running?.answered || running.ended) return;
    running.answered = false;
    running.callsAfterAnswer = { ...running.callsAfterAnswer, count: running.callsAfterAnswer.count + 1 };
  }

  /** An announced next prompt runs in this turn once a message joins it. */
  private adoptNextPrompt(): AcpPromptNotice | null {
    const next = this.nextPrompt;
    if (!next) return null;
    this.running = startedPrompt(next, true, false);
    this.nextPrompt = null;
    return next.notice;
  }
}
