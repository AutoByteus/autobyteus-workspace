import type { AcpPromptNotice } from "../acp-agent-session-profile.js";

export type AcpPromptSignal = Readonly<{ promptId: string; notice: AcpPromptNotice | null }>;
type RunningPrompt = AcpPromptSignal & { startedByAgent: boolean; compactCommand: boolean; ended: boolean };

/**
 * One turn's messages and the agent's prompts that precede them. Starts are FIFO, but an
 * answer (including refusal before a start) belongs to its particular session/prompt request.
 */
export class AcpTurnPrompts {
  readonly origin: "input" | "provider";
  private sent = 0;
  private unanswered = 0;
  private readonly waitingToRun = new Map<number, boolean>();
  private running: RunningPrompt | null = null;
  private nextPrompt: AcpPromptSignal | null = null;

  constructor(opener?: AcpPromptSignal) {
    this.origin = opener ? "provider" : "input";
    if (opener) this.running = { ...opener, startedByAgent: true, compactCommand: false, ended: false };
  }

  /** A join before the last answer brings an already-announced next prompt into this turn. */
  messageSent({ compactCommand }: { compactCommand: boolean }): { request: number; notice: AcpPromptNotice | null } {
    const request = ++this.sent;
    this.unanswered++;
    this.waitingToRun.set(request, compactCommand);
    const next = this.nextPrompt;
    if (next) {
      this.running = { ...next, startedByAgent: true, compactCommand: false, ended: false };
      this.nextPrompt = null;
    }
    return { request, notice: next?.notice ?? null };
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
    if (startedByAgent && first.done) {
      this.nextPrompt = prompt;
      return false;
    }
    const compactCommand = !startedByAgent && !first.done && first.value[1];
    if (!startedByAgent && !first.done) this.waitingToRun.delete(first.value[0]);
    this.running = { ...prompt, startedByAgent, compactCommand, ended: false };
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
  promptEnded(promptId: string): boolean {
    if (this.nextPrompt?.promptId === promptId) this.nextPrompt = null;
    if (this.running?.promptId !== promptId || this.running.ended) return false;
    this.running.ended = true;
    return this.running.startedByAgent;
  }

  get compactCommand(): boolean | null {
    return this.running && !this.running.ended ? this.running.compactCommand : null;
  }

  get isOver(): boolean {
    return this.unanswered === 0 && !(this.running?.startedByAgent && !this.running.ended);
  }

  get next(): AcpPromptSignal | null { return this.nextPrompt; }
}
