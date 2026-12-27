import type { ApplicationConversationBackgroundWork } from "../../agent-execution/runtime/application-conversation-runs.js";

/** How long after an attempt a waiting switch is tried again. */
const TRY_AGAIN_MS = 2_000;
/** A runtime that has not said for this long what it runs in the background counts as running nothing. */
const UNKNOWN_COUNTS_AS_NONE_MS = 60_000;

/** Why a conversation's switch waits: its quiet check said no, a command it runs in the background, or its binding's end. */
export type WaitingSwitchReason = "not_quiet" | "background_work" | "binding_ending";

/**
 * When a binding's waiting switches are tried again with nobody asking (autobyteus-98 DS-005). Nothing tells when a
 * background command ends, so it is asked again; and a quiet check that said no while the binding does no turn gets no
 * rest to try it. One timer a binding. A conversation is its binding and member address.
 */
export class ApplicationWaitingSwitchFollowUp {
  private readonly timers = new Map<string, NodeJS.Timeout>();
  /** Since when a conversation's runtime has not answered. */
  private readonly unansweredSince = new Map<string, number>();
  private disposed = false;

  constructor(private readonly dependencies: Readonly<{
    isWorking(bindingId: string): boolean;
    tryAgain(applicationId: string, bindingId: string): void;
  }>) {}

  /** The answer the switch goes by: `unknown` for a whole minute of attempts counts as `none`. */
  backgroundWork(bindingId: string, memberAddress: string, answer: ApplicationConversationBackgroundWork): ApplicationConversationBackgroundWork {
    const conversation = `${bindingId}\n${memberAddress}`;
    if (answer !== "unknown") {
      this.unansweredSince.delete(conversation);
      return answer;
    }
    const since = this.unansweredSince.get(conversation) ?? Date.now();
    this.unansweredSince.set(conversation, since);
    return Date.now() - since >= UNKNOWN_COUNTS_AS_NONE_MS ? "none" : "unknown";
  }

  /** A conversation's switch no longer waits. */
  forget(bindingId: string, memberAddress: string): void {
    this.unansweredSince.delete(`${bindingId}\n${memberAddress}`);
  }

  /** Told after every attempt on a binding, with why each of its conversations still waits. */
  follow(applicationId: string, bindingId: string, waitingFor: readonly WaitingSwitchReason[]): void {
    clearTimeout(this.timers.get(bindingId));
    this.timers.delete(bindingId);
    const again = waitingFor.includes("background_work")
      || (waitingFor.includes("not_quiet") && !this.dependencies.isWorking(bindingId));
    if (this.disposed || !again) return;
    const timer = setTimeout(() => {
      this.timers.delete(bindingId);
      this.dependencies.tryAgain(applicationId, bindingId);
    }, TRY_AGAIN_MS);
    timer.unref?.();
    this.timers.set(bindingId, timer);
  }

  dispose(): void {
    this.disposed = true;
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
  }
}
